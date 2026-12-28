import { randomBytes } from 'node:crypto';
import { plural } from '../../../../shared/format.js';
import { isAbove, roleIn } from '../../../../shared/roles.js';
import { transaction } from '../../config/database.js';
import { onlinePayments, env } from '../../config/env.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as categories from '../categories/categories.model.js';
import { openChapter } from '../chapters/chapters.service.js';
import * as emails from '../emails/emails.model.js';
import { tell } from '../emails/emails.service.js';
import * as fees from '../fees/fees.service.js';
import * as members from '../members/members.model.js';
import * as payments from '../payments/payments.model.js';
import * as visitors from '../visitors/visitors.model.js';
import * as model from './applications.model.js';
import { join, welcome } from './joining.service.js';

/* For everyone, without signing in */

export async function form(slug) {
  const chapter = await openChapter(slug);
  const [list, choices] = await Promise.all([model.categoriesTaken(chapter.id), fees.choices(chapter.id, 'joining')]);
  const prices = await Promise.all(choices.map(async fee => ({ ...fee, text: await fees.priceText(fee.amount) })));
  return { chapter: { name: chapter.name }, categories: list, fees: prices };
}

/* Returns the code of the applicant's own page, or null for a bot */
export async function apply(slug, { bot, by, values }) {
  if (bot) return null;
  const chapter = await openChapter(slug);
  if (!(await categories.isActive(values.category_id))) throw new Invalid('Please choose your type of business.');
  const lengths = await fees.choices(chapter.id, 'joining');
  if (lengths.length > 1 && !values.years) throw new Invalid('Please choose the number of years.');
  if (await model.sentInLastHour(chapter.id) >= 30) {
    throw new Invalid('We are getting a lot of applications right now. Please try again in an hour.');
  }
  const host = by ? await members.findByInviteCode(by, chapter.id) : null;
  const code = randomBytes(18).toString('base64url');
  const saved = await model.insert({
    ...values, years: lengths.length > 1 ? values.years : lengths[0]?.years ?? 1,
    chapter_id: chapter.id, referred_by: host?.id ?? null, track_code: code,
  });
  if (!saved) {
    throw new Invalid('We already have an open application with this email address. Please use the link you were given, or contact Vmitr.');
  }
  await tell('application', values.email, { name: values.name, chapter: chapter.name }, { href: `/application/${code}` });
  for (const lead of await members.leadersOf(chapter.id, ['head', 'joining'])) {
    await tell('application_new', lead.email, { name: lead.name, from: values.name, chapter: chapter.name },
      { href: `/dashboard/chapter/${chapter.slug}/applications/${saved.id}` });
  }
  return code;
}

/* The applicant's own page. The code in its address is their key, so no sign-in is needed. */
export async function track(code) {
  const application = await model.findByCode(code);
  if (!application) throw new NotFound();
  const payment = await payments.latestOfApplication(application.id);
  return { application, payment: payment ?? null, online: onlinePayments, test: env.pretendPayments };
}

export const withdraw = code => transaction(async db => {
  const application = await model.withdraw(code, db);
  if (!application) throw new Invalid('This application is already closed.');
  await payments.cancelOfApplication(application.id, db);
});

/* For the leaders of a chapter, and Vmitr admins */

export const list = chapter => model.list(chapter?.id);

async function find(chapter, id) {
  const application = await model.find(id, chapter.id);
  if (!application) throw new NotFound();
  return application;
}

export async function show(chapter, id) {
  const application = await find(chapter, id);
  const [visits, options, fee] = await Promise.all([
    visitors.visitsOf(chapter.id, application.phone),
    model.categoriesWithHolders(chapter.id, application.category_id),
    fees.feeFor(chapter.id, 'joining', application.years),
  ]);
  return { application, visits, categories: options, price: fee ? await fees.priceText(fee) : null };
}

/* The chapter recommends or declines. Vmitr has the last word, and can still decline after approving. */
export async function review(me, chapter, id, { step, note }) {
  const application = await find(chapter, id);
  const from = step === 'declined' && isAbove(roleIn(me, chapter, 'joining')) ? ['new', 'recommended', 'approved'] : ['new', 'recommended'];
  await transaction(async db => {
    if (!(await model.move(id, from, { status: step, note }, db))) throw new Invalid('This application was already answered.');
    if (step === 'declined') await payments.cancelOfApplication(id, db);
    await record(me, `${step === 'declined' ? 'Declined' : 'Recommended'} the application of ${application.name}`, chapter.id, db);
  });
  if (step === 'declined') await tell('application_declined', application.email, { name: application.name, chapter: chapter.name });
}

/* Vmitr approves. With a joining fee the applicant pays next; without one they join at once. */
export async function approve(me, chapter, id, { category, exception }) {
  const application = await find(chapter, id);
  if (await members.emailTaken(application.email)) throw new Invalid('A member already uses this email address.');
  if (await members.seatTaken(chapter.id, category) && !exception) {
    throw new Invalid('The chapter already has a member in this category. Choose another category, or tick the exception.');
  }
  const { years } = application;
  const fee = await fees.feeFor(chapter.id, 'joining', years);
  const price = fee ? await fees.withTax(fee) : null;
  const member = await transaction(async db => {
    if (!(await model.move(id, ['new', 'recommended'], { status: 'approved', category_id: category }, db))) {
      throw new Invalid('This application was already answered.');
    }
    await record(me, `Approved the application of ${application.name}`, chapter.id, db);
    if (!price) return join(id, years, db);
    await payments.insert({
      kind: 'joining', application_id: id, chapter_id: chapter.id, years, label: `Vmitr membership, ${plural(years, 'year')}`, ...price,
    }, db);
    return null;
  });
  await tell('application_approved', application.email, { name: application.name, chapter: chapter.name },
    { href: `/application/${application.track_code}` });
  if (member) await welcome(member);
  return price ? 'Approved. They can pay now.' : 'Approved. They are a member now; send them their sign-in link.';
}

/* People who did not join can ask for their details to be deleted */
export async function erase(me, id) {
  const gone = await model.removeClosed(id);
  if (!gone) throw new Invalid('Only a declined or withdrawn application without a payment can be deleted.');
  await emails.removeTo(gone.email);
  await record(me, 'Deleted a closed application', gone.chapter_id);
}
