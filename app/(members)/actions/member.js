'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireChapterMember, requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { action, choice, date, email, id, link, phone, Problem, text, whole } from '@/lib/app/forms';
import { businessKind, heat, longDay, referralStatus, time, today } from '@/lib/app/format';
import { send } from '@/lib/app/mail';
import { siteUrl } from '@/lib/app/people';

const locked = new Problem('This entry was closed with a weekly meeting, so it can no longer be changed.');

const colleague = async (me, memberId) => {
  const [other] = await sql`select id, name, email from members where id = ${memberId} and chapter_id = ${me.chapter_id} and status = 'active' and id <> ${me.id}`;
  if (!other) throw new Problem('Please choose another active member of your chapter.');
  return other;
};

export const saveReferral = action(async form => {
  const me = await requireChapterMember();
  const entry = id(form, 'id', 'the referral', { optional: true });
  const receiver = await colleague(me, id(form, 'receiver', 'who the referral is for'));
  const values = {
    receiver_id: receiver.id,
    own_need: form.get('own_need') === 'yes',
    contact_name: text(form, 'contact_name', 'the contact’s name'),
    contact_phone: phone(form, 'contact_phone', { optional: true }),
    contact_email: email(form, 'contact_email', { optional: true }),
    introduced: text(form, 'introduced', 'what you have already done', { optional: true }),
    note: text(form, 'note', 'the note', { max: 1000, optional: true }),
    heat: whole(form, 'heat', 'how ready they are', 1, heat.length - 1),
  };
  if (!values.contact_phone && !values.contact_email) throw new Problem('Please add a phone number or an email address, so the member can get in touch.');
  if (entry) {
    const [saved] = await sql`update referrals set ${sql(values)} where id = ${entry} and giver_id = ${me.id} and meeting_id is null and status = 'new' returning id`;
    if (!saved) throw new Problem('This referral can no longer be changed, because the member has started on it or the week was closed.');
  } else {
    await sql`insert into referrals ${sql({ ...values, chapter_id: me.chapter_id, giver_id: me.id })}`;
    await send(receiver.email, `${me.name} has a referral for you`, [`Hello ${receiver.name},`, `${me.name} has passed you a referral. Their contact details are in your dashboard. A quick call usually works best.`], { label: 'See the referral', href: `${siteUrl()}/dashboard/referrals` });
  }
  redirect('/dashboard/referrals?view=given&done=referral');
});

const stages = { new: 0, contacted: 1, talking: 2, won: 3 };

export const moveReferral = action(async form => {
  const me = await requireChapterMember();
  const entry = id(form, 'id', 'the referral');
  const status = choice(form, 'status', 'a status', Object.keys(referralStatus));
  const [saved] = await sql`
    update referrals set status = ${status}, status_at = now(), stage = ${status in stages ? stages[status] : sql`least(stage, 2)`}
    where id = ${entry} and receiver_id = ${me.id} returning id`;
  if (!saved) throw new Problem('Only the member who received this referral can move it.');
  if (status === 'won') redirect(`/dashboard/add/business?referral=${entry}`);
  revalidatePath('/dashboard', 'layout');
  return { done: 'Saved' };
});

export const saveBusiness = action(async form => {
  const me = await requireChapterMember();
  const entry = id(form, 'id', 'the entry', { optional: true });
  const referral = id(form, 'referral', 'the referral', { optional: true });
  const values = {
    kind: choice(form, 'kind', 'the kind of business', Object.keys(businessKind)),
    amount: whole(form, 'amount', 'the amount', 1, 1e9),
    received_on: date(form, 'received_on', 'the business', { past: true }),
    note: text(form, 'note', 'the note', { max: 1000, optional: true }),
  };
  if (referral) {
    const [source] = await sql`select giver_id from referrals where id = ${referral} and receiver_id = ${me.id}`;
    if (!source) throw new Problem('That referral was not given to you.');
    Object.assign(values, { referral_id: referral, giver_id: source.giver_id, giver_name: '' });
  } else if (form.get('giver') === 'other') {
    Object.assign(values, { referral_id: null, giver_id: null, giver_name: text(form, 'giver_name', 'who you want to thank') });
  } else {
    const giver = id(form, 'giver', 'who you want to thank');
    const [same] = entry ? await sql`select id from business where id = ${entry} and member_id = ${me.id} and giver_id = ${giver}` : [];
    Object.assign(values, { referral_id: null, giver_id: same ? giver : (await colleague(me, giver)).id, giver_name: '' });
  }
  if (entry) {
    const [saved] = await sql`update business set ${sql(values)} where id = ${entry} and member_id = ${me.id} and meeting_id is null returning id`;
    if (!saved) throw locked;
  } else {
    await sql.begin(async db => {
      await db`insert into business ${db({ ...values, chapter_id: me.chapter_id, member_id: me.id })}`;
      if (referral) await db`update referrals set status = 'won', stage = 3, status_at = now() where id = ${referral} and status <> 'won'`;
    });
  }
  redirect('/dashboard/business?done=business');
});

export const saveOneToOne = action(async form => {
  const me = await requireChapterMember();
  const entry = id(form, 'id', 'the entry', { optional: true });
  const other = await colleague(me, id(form, 'other', 'who you met'));
  const values = {
    other_id: other.id,
    invited_by: form.get('invited_by') === 'them' ? other.id : me.id,
    met_on: date(form, 'met_on', 'the meeting', { past: true }),
    place: text(form, 'place', 'the place', { optional: true }),
    notes: text(form, 'notes', 'what you talked about', { max: 1000, optional: true }),
  };
  try {
    if (entry) {
      const [saved] = await sql`update one_to_ones set ${sql(values)} where id = ${entry} and member_id = ${me.id} and meeting_id is null returning id`;
      if (!saved) throw locked;
    } else {
      await sql`insert into one_to_ones ${sql({ ...values, chapter_id: me.chapter_id, member_id: me.id })}`;
    }
  } catch (error) {
    if (error.code === '23505') throw new Problem(`A one-to-one with ${other.name} on that day is already recorded. You both get credit for it.`);
    throw error;
  }
  redirect('/dashboard/one-to-ones?done=one-to-one');
});

export const deleteEntry = action(async form => {
  const me = await requireChapterMember();
  const entry = id(form, 'id', 'the entry');
  const kind = choice(form, 'kind', 'the entry', ['referral', 'business', 'one-to-one']);
  const [gone] = kind === 'referral'
    ? await sql`delete from referrals where id = ${entry} and giver_id = ${me.id} and meeting_id is null and status = 'new' returning id`
    : kind === 'business'
      ? await sql`delete from business where id = ${entry} and member_id = ${me.id} and meeting_id is null returning id`
      : await sql`delete from one_to_ones where id = ${entry} and member_id = ${me.id} and meeting_id is null returning id`;
  if (!gone) throw kind === 'referral' ? new Problem('This referral can no longer be deleted, because the member has started on it or the week was closed.') : locked;
  redirect(`/dashboard/${kind === 'referral' ? 'referrals?view=given&' : kind === 'business' ? 'business?' : 'one-to-ones?'}done=deleted`);
});

export const saveProfile = action(async form => {
  const me = await requireMember();
  const gstin = text(form, 'gstin', 'the GSTIN', { max: 15, optional: true }).toUpperCase();
  const pan = text(form, 'pan', 'the PAN', { max: 10, optional: true }).toUpperCase();
  if (gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) throw new Problem('Please check the GSTIN. It has 15 letters and numbers.');
  if (pan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(pan)) throw new Problem('Please check the PAN. It looks like ABCDE1234F.');
  const ask = text(form, 'weekly_ask', 'this week’s ask', { max: 300, optional: true });
  await sql`update members set ${sql({
    phone: phone(form, 'phone'),
    about: text(form, 'about', 'the description', { max: 1500, optional: true }),
    keywords: text(form, 'keywords', 'the keywords', { max: 300, optional: true }),
    ideal_referral: text(form, 'ideal_referral', 'your ideal referral', { max: 600, optional: true }),
    weekly_ask: ask,
    weekly_ask_on: ask === me.weekly_ask ? me.weekly_ask_on : today(),
    website: link(form, 'website', 'the website address'),
    city: text(form, 'city', 'the area', { max: 80, optional: true }),
    gstin,
    pan,
  })} where id = ${me.id}`;
  revalidatePath('/dashboard', 'layout');
  return { done: 'Your profile is saved.' };
});

/* The browser has already made the picture small; the server checks what it really is */
const kinds = [['image/jpeg', 'ffd8ff'], ['image/png', '89504e470d0a1a0a'], ['image/webp', '52494646']];

export async function savePicture(which, picture) {
  const me = await requireMember();
  const column = { photo: 'photo_id', logo: 'logo_id' }[which];
  const data = picture instanceof Blob && picture.size <= 400_000 ? Buffer.from(await picture.arrayBuffer()) : null;
  const type = data && kinds.find(([, start]) => data.toString('hex', 0, 8).startsWith(start))?.[0];
  if (!column || !type) return { error: 'That picture could not be used. Please try a JPG or PNG.' };
  await sql.begin(async db => {
    const [image] = await db`insert into images (member_id, type, data) values (${me.id}, ${type}, ${data}) returning id`;
    await db`update members set ${db({ [column]: image.id })} where id = ${me.id}`;
    if (me[column]) await db`delete from images where id = ${me[column]}`;
  });
  revalidatePath('/dashboard', 'layout');
  return {};
}

export const requestChange = action(async form => {
  const me = await requireMember();
  const field = choice(form, 'field', 'what to change', ['name', 'company', 'category']);
  const value = field === 'category' ? id(form, 'category', 'a category') : text(form, 'value', 'the new text');
  if (field === 'category' && !(await sql`select from categories where id = ${value} and active`).length) throw new Problem('Please choose a category.');
  await sql`insert into change_requests (member_id, field, value) values (${me.id}, ${field}, ${value})
    on conflict (member_id, field) where status = 'waiting' do update set value = excluded.value, created_at = now()`;
  revalidatePath('/dashboard/profile');
  return { done: 'Sent to Vmitr. You will see the change here once it is approved.' };
});

export const inviteVisitor = action(async form => {
  const me = await requireChapterMember();
  const meeting = id(form, 'meeting', 'a meeting');
  const [when] = await sql`select id, held_on, start_time, venue from meetings where id = ${meeting} and chapter_id = ${me.chapter_id} and status = 'planned' and held_on >= ${today()}`;
  if (!when) throw new Problem('Please choose a coming meeting.');
  const visitor = { name: text(form, 'name', 'the visitor’s name', { max: 100 }), company: text(form, 'company', 'the business', { optional: true }), phone: phone(form, 'phone'), email: email(form, 'email', { optional: true }) };
  const [saved] = await sql`insert into visitors ${sql({ ...visitor, chapter_id: me.chapter_id, meeting_id: when.id, invited_by: me.id })} on conflict do nothing returning id`;
  if (!saved) throw new Problem('Someone has already invited this person to that meeting.');
  const href = `${siteUrl()}/visit/${me.chapter_slug}?invite=${saved.id}`;
  const about = `${longDay(when.held_on)}, ${time(when.start_time)}, ${when.venue}`;
  await send(visitor.email, `${me.name} has invited you to a Vmitr meeting`, [`Hello ${visitor.name},`, `${me.name} would like you to visit the ${me.chapter} chapter of Vmitr and meet other business owners.`, about], { label: 'Confirm your visit', href });
  revalidatePath('/dashboard/visitors');
  return { done: `${visitor.name} is on the list. Now send the invitation.`, share: { phone: visitor.phone, text: `Hello ${visitor.name}, I would like to invite you to our Vmitr business meeting on ${about}. Please confirm here: ${href}` } };
});

export const nameSubstitute = action(async form => {
  const me = await requireChapterMember();
  const meeting = id(form, 'meeting', 'a meeting');
  const [when] = await sql`select id from meetings where id = ${meeting} and chapter_id = ${me.chapter_id} and status = 'planned' and held_on >= ${today()}`;
  if (!when) throw new Problem('That meeting can no longer be changed.');
  if (form.get('remove')) {
    await sql`delete from attendance where meeting_id = ${when.id} and member_id = ${me.id} and mark = 'substitute'`;
  } else {
    const values = { mark: 'substitute', substitute_name: text(form, 'name', 'your substitute’s name', { max: 100 }), substitute_phone: phone(form, 'phone') };
    await sql`insert into attendance ${sql({ ...values, meeting_id: when.id, member_id: me.id })} on conflict (meeting_id, member_id) do update set ${sql(values)}`;
  }
  revalidatePath('/dashboard/meetings');
  return { done: form.get('remove') ? 'Substitute removed.' : 'Your substitute is on the list.' };
});
