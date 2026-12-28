import { today } from '../../../../shared/format.js';
import { addYears } from '../../utils/dates.js';
import { record } from '../activity/activity.service.js';
import { passwordLink } from '../auth/auth.service.js';
import { tell } from '../emails/emails.service.js';
import * as members from '../members/members.model.js';
import * as visitors from '../visitors/visitors.model.js';
import * as model from './applications.model.js';

/* Turns an approved application into a member. Runs inside the transaction of the payment or the approval. */
export async function join(applicationId, years, db) {
  const who = await model.lock(applicationId, db);
  if (who.status === 'joined') return null;
  /* Money that has arrived is never refused, so a clash is left for an admin to sort out */
  if (await members.emailTaken(who.email, db)) {
    await record(null, `${who.name} paid, but their email address already belongs to a member. Please add them by hand.`, who.chapter_id, db);
    return null;
  }
  const member = await members.insert({
    name: who.name, company: who.company, email: who.email, phone: who.phone, gstin: who.gstin, about: who.about,
    chapter_id: who.chapter_id, category_id: who.category_id,
    category_exception: await members.seatTaken(who.chapter_id, who.category_id, db),
    renews_on: years ? addYears(today(), years) : null, consent_at: who.consent_at, sponsor_id: who.referred_by,
  }, db);
  await model.markJoined(who.id, member.id, db);
  await visitors.markJoined(who.chapter_id, who.phone, db);
  await record(null, `${who.name} joined ${who.chapter}`, who.chapter_id, db);
  return member;
}

/* Sends a new member their first sign-in link */
export async function welcome(member) {
  await tell('invitation', member.email, { name: member.name }, { href: await passwordLink(member.id, 24 * 7) });
}
