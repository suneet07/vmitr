'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { action, choice, date, gstin, id, Problem, text, whole } from '@/lib/app/forms';
import { plural, rupees } from '@/lib/app/format';
import { record } from '@/lib/app/people';
import { scoreParts } from '@/lib/app/score';
import { fieldsOf, wording } from '@/lib/app/wording';

const feeNames = { joining: 'joining', renewal: 'renewal', late: 'late' };

export const saveFee = action(async form => {
  const me = await requireAdmin();
  const kind = choice(form, 'kind', 'the kind of fee', Object.keys(feeNames));
  const fee = { kind, chapter_id: id(form, 'chapter', 'a chapter', { optional: true }), years: kind === 'late' ? 1 : whole(form, 'years', 'the number of years', 1, 3), amount: whole(form, 'amount', 'the amount', 0, 1e7), starts_on: date(form, 'starts_on', 'the start') };
  await sql`insert into fees ${sql(fee)}`;
  await record(me, `Set the ${kind} fee${kind === 'late' ? '' : ` for ${plural(fee.years, 'year')}`} to ${rupees(fee.amount)}`, fee.chapter_id);
  revalidatePath('/dashboard/admin/fees');
  return { done: 'Saved. Open payments keep their earlier price.' };
});

export const removeFee = action(async form => {
  const me = await requireAdmin();
  const [gone] = await sql`delete from fees where id = ${id(form, 'id', 'the fee')} returning *`;
  if (gone) await record(me, `Removed a ${gone.kind} fee of ${rupees(gone.amount)}`, gone.chapter_id);
  revalidatePath('/dashboard/admin/fees');
  return {};
});

export const saveSeller = action(async form => {
  const me = await requireAdmin();
  const percent = String(form.get('gst_percent') ?? '').trim();
  if (percent && !/^\d{1,2}(\.\d{1,2})?$/.test(percent)) throw new Problem('Please enter the GST rate as a number, such as 18.');
  const values = {
    legal_name: text(form, 'legal_name', 'the name on invoices'), address: text(form, 'address', 'the address', { max: 500, optional: true }), gstin: gstin(form), sac: text(form, 'sac', 'the SAC code', { max: 10, optional: true }),
    gst_percent: percent || null, invoice_prefix: text(form, 'invoice_prefix', 'the start of invoice numbers', { max: 4 }).toUpperCase(), late_days: whole(form, 'late_days', 'the days before a late fee', 0, 90),
  };
  if (!/^[A-Z0-9-]+$/.test(values.invoice_prefix)) throw new Problem('Invoice numbers can start with letters and numbers only.');
  if (percent && !values.gstin) throw new Problem('A GST rate needs your GSTIN too.');
  await sql`update settings set ${sql(values)}`;
  await record(me, 'Changed the invoice and GST details');
  revalidatePath('/dashboard', 'layout');
  return { done: 'Saved. Earlier invoices stay as they were.' };
});

export const savePoints = action(async form => {
  const me = await requireAdmin();
  const points = Object.fromEntries(Object.entries(scoreParts).map(([key, part]) => [key, [whole(form, `worth-${key}`, `the points for ${part.label.toLowerCase()}`, 0, 100), whole(form, `full-${key}`, `the target for ${part.label.toLowerCase()}`, 1, 500)]]));
  if (Object.values(points).reduce((sum, [worth]) => sum + worth, 0) !== 100) throw new Problem('The points should add up to 100.');
  await sql`update settings set points = ${sql.json(points)}`;
  await record(me, 'Changed how the participation score works');
  revalidatePath('/dashboard', 'layout');
  return { done: 'Saved. Every score uses this from now on.' };
});

const slides = ['text', 'visitors', 'members', 'speaker', 'numbers', 'news'];
export const saveAgenda = action(async form => {
  const me = await requireAdmin();
  const [kinds, titles, minutes, texts] = ['kind', 'title', 'minutes', 'text'].map(name => form.getAll(name).map(String));
  const agenda = kinds.map((kind, index) => ({ kind, title: titles[index].trim().slice(0, 100), minutes: Number(minutes[index]), text: texts[index].trim().slice(0, 600) })).filter(item => item.title);
  if (!agenda.length || agenda.length > 30) throw new Problem('Please keep between 1 and 30 parts.');
  if (agenda.some(item => !slides.includes(item.kind) || !(item.minutes >= 0.5 && item.minutes <= 120))) throw new Problem('Please give each part a time from half a minute to 120 minutes.');
  await sql`update settings set agenda = ${sql.json(agenda)}`;
  await record(me, 'Changed the meeting agenda');
  revalidatePath('/dashboard', 'layout');
  return { done: 'Saved. The meeting presenter uses it from now on.' };
});

export const saveWording = action(async form => {
  const me = await requireAdmin();
  const key = choice(form, 'key', 'the email', Object.keys(wording));
  if (form.get('step') === 'reset') {
    await sql`delete from wording where key = ${key}`;
  } else {
    const row = { key, subject: text(form, 'subject', 'the subject', { max: 200 }), body: text(form, 'body', 'the text', { max: 4000 }), active: Boolean(wording[key].secret) || form.get('active') === 'yes' };
    const known = fieldsOf(wording[key]);
    const wrong = fieldsOf(row)?.find(word => !known.includes(word));
    if (wrong) throw new Problem(`${wrong} cannot be filled in for this email. You can use ${known.join(', ')}.`);
    await sql`insert into wording ${sql(row)} on conflict (key) do update set ${sql(row)}`;
  }
  await record(me, `Changed the email “${wording[key].title}”`);
  revalidatePath('/dashboard/admin/wording');
  return { done: 'Saved.' };
});
