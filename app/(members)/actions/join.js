'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin, requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { action, choice, email, gstin, id, phone, Problem, text, whole } from '@/lib/app/forms';
import { plural } from '@/lib/app/format';
import { tell } from '@/lib/app/mail';
import { feeChoices, feeFor, join, seatTaken, welcome, withTax } from '@/lib/app/money';
import { record } from '@/lib/app/people';

/* The public application form */
export const apply = action(async form => {
  if (form.get('website')) return { done: 'Thank you.' }; /* a hidden field that only bots fill in */
  const [chapter] = await sql`select id, name, slug from chapters where slug = ${String(form.get('chapter'))} and active`;
  if (!chapter) throw new Problem('Please choose a chapter.');
  if (form.get('consent') !== 'yes') throw new Problem('Please read and accept the privacy notice.');
  const category = id(form, 'category', 'your type of business');
  if (!(await sql`select from categories where id = ${category} and active`).length) throw new Problem('Please choose your type of business.');
  const lengths = await feeChoices(chapter.id, 'joining');
  const values = {
    name: text(form, 'name', 'your name', { max: 100 }), company: text(form, 'company', 'your business name'), email: email(form, 'email'), phone: phone(form, 'phone'), gstin: gstin(form),
    about: text(form, 'about', 'what your business does', { max: 1500 }), experience: text(form, 'experience', 'your experience', { max: 1000, optional: true }),
    years: lengths.length > 1 ? whole(form, 'years', 'the number of years', 1, 3) : lengths[0]?.years ?? 1,
  };
  const [{ count }] = await sql`select count(*)::int from applications where chapter_id = ${chapter.id} and created_at > now() - interval '1 hour'`;
  if (count >= 30) throw new Problem('We are getting a lot of applications right now. Please try again in an hour.');
  const [host] = await sql`select id from members where invite_code = ${String(form.get('by') ?? '')} and chapter_id = ${chapter.id} and status = 'active'`;
  const code = randomBytes(18).toString('base64url');
  const [saved] = await sql`insert into applications ${sql({ ...values, chapter_id: chapter.id, category_id: category, referred_by: host?.id ?? null, track_code: code })} on conflict (chapter_id, email) where status in ('new', 'recommended', 'approved') do nothing returning id`;
  if (!saved) throw new Problem('We already have an open application with this email address. Please use the link you were given, or contact Vmitr.');
  await tell('application', values.email, { name: values.name, chapter: chapter.name }, { href: `/application/${code}` });
  const leads = await sql`select m.name, m.email from members m where m.chapter_id = ${chapter.id} and m.status = 'active' and exists (select from jobs where member_id = m.id and job in ('head', 'joining'))`;
  for (const lead of leads) await tell('application_new', lead.email, { name: lead.name, from: values.name, chapter: chapter.name }, { href: `/dashboard/chapter/${chapter.slug}/applications/${saved.id}` });
  redirect(`/application/${code}?new=1`);
});

export const withdraw = action(async form => {
  await sql.begin(async db => {
    const [gone] = await db`update applications set status = 'withdrawn' where track_code = ${String(form.get('code'))} and status in ('new', 'recommended', 'approved') returning id`;
    if (!gone) throw new Problem('This application is already closed.');
    await db`update payments set status = 'cancelled' where application_id = ${gone.id} and status = 'due'`;
  });
  revalidatePath('/application', 'layout');
  return { done: 'Your application is withdrawn.' };
});

const find = async (form, chapter) => {
  const [row] = await sql`select * from applications where id = ${id(form, 'id', 'the application')} and chapter_id = ${chapter.id}`;
  if (!row) throw new Problem('That application was not found.');
  return row;
};

/* The chapter recommends or declines. Vmitr has the last word. */
export const review = action(async form => {
  const { me, chapter } = await requireLeader(String(form.get('chapter')), 'joining');
  const step = choice(form, 'step', 'an answer', ['recommended', 'declined']);
  const row = await find(form, chapter);
  const note = text(form, 'note', 'the note', { max: 1000, optional: true });
  await sql.begin(async db => {
    const [saved] = await db`update applications set status = ${step}, note = ${note} where id = ${row.id} and status in ${db(step === 'declined' && me.is_admin ? ['new', 'recommended', 'approved'] : ['new', 'recommended'])} returning id`;
    if (!saved) throw new Problem('This application was already answered.');
    if (step === 'declined') await db`update payments set status = 'cancelled' where application_id = ${row.id} and status = 'due'`;
    await record(me, `${step === 'declined' ? 'Declined' : 'Recommended'} the application of ${row.name}`, chapter.id, db);
  });
  if (step === 'declined') await tell('application_declined', row.email, { name: row.name, chapter: chapter.name });
  revalidatePath('/dashboard', 'layout');
  return { done: 'Saved.' };
});

/* Vmitr approves. With a joining fee the applicant pays next; without one they join at once. */
export const approve = action(async form => {
  const me = await requireAdmin();
  const { chapter } = await requireLeader(String(form.get('chapter')), 'joining');
  const row = await find(form, chapter);
  const category = id(form, 'category', 'the category');
  if ((await sql`select from members where email = ${row.email}`).length) throw new Problem('A member already uses this email address.');
  if (await seatTaken(sql, chapter.id, category) && form.get('exception') !== 'yes') throw new Problem('The chapter already has a member in this category. Choose another category, or tick the exception.');
  const fee = await feeFor(chapter.id, 'joining', row.years);
  const member = await sql.begin(async db => {
    const [saved] = await db`update applications set status = 'approved', category_id = ${category} where id = ${row.id} and status in ('new', 'recommended') returning id`;
    if (!saved) throw new Problem('This application was already answered.');
    await record(me, `Approved the application of ${row.name}`, chapter.id, db);
    if (fee) await db`insert into payments ${db({ kind: 'joining', application_id: row.id, chapter_id: chapter.id, years: row.years, label: `Vmitr membership, ${plural(row.years, 'year')}`, ...(await withTax(fee)) })}`;
    return fee ? null : join(db, row.id, row.years);
  });
  await tell('application_approved', row.email, { name: row.name, chapter: chapter.name }, { href: `/application/${row.track_code}` });
  await welcome(member);
  revalidatePath('/dashboard', 'layout');
  return { done: fee ? 'Approved. They can pay now.' : 'Approved. They are a member now; send them their sign-in link.' };
});

/* People who did not join can ask for their details to be deleted */
export const eraseApplication = action(async form => {
  const me = await requireAdmin();
  const [gone] = await sql`delete from applications a where id = ${id(form, 'id', 'the application')} and status in ('declined', 'withdrawn') and not exists (select from payments where application_id = a.id and status = 'paid') returning chapter_id, email`;
  if (!gone) throw new Problem('Only a declined or withdrawn application without a payment can be deleted.');
  await sql`delete from emails where to_email = ${gone.email}`;
  await record(me, 'Deleted a closed application', gone.chapter_id);
  redirect('/dashboard/admin/applications?done=deleted_application');
});
