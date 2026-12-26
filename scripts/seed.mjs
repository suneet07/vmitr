/* Fills an empty database with made-up members, for trying things out. `npm run seed` signs everyone up with the password below.
   It refuses to run on a database that already has members. */
import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';
import { cleanAddress } from '../lib/app/address.mjs';

const password = 'vmitr-test-2026';
const sql = postgres(cleanAddress(process.env.POSTGRES_URL), { max: 1, prepare: false });
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY).auth.admin;

/* The same "random" numbers every time, so the screens can be compared between runs */
let seed = 7;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const upTo = count => Math.floor(chance() * count);
const pick = list => list[upTo(list.length)];
const daysAgo = days => new Date(Date.now() + 5.5 * 36e5 - days * 864e5).toISOString().slice(0, 10);

const people = [
  ['Asha Example', 'Example Interiors', 'Interior designer', 'asha'], ['Bharat Sample', 'Sample Prints', 'Gifts and printing', 'bharat'],
  ['Charu Demo', 'Demo Tax Desk', 'Accountant', 'charu'], ['Dev Placeholder', 'Placeholder Solar', 'Solar and energy', 'dev'],
  ['Esha Testwala', 'Testwala Caterers', 'Caterer', 'esha'], ['Farhan Mockup', 'Mockup Legal', 'Lawyer', 'farhan'],
  ['Gita Trial', 'Trial Travels', 'Travel agent', 'gita'], ['Hari Specimen', 'Specimen Software', 'Software and websites', 'hari'],
  ['Isha Draft', 'Draft Jewels', 'Jeweller', 'isha'], ['Jatin Pretend', 'Pretend Properties', 'Property dealer', 'jatin'],
];

if ((await sql`select from members limit 1`).length) {
  console.error('This database already has members, so nothing was added.');
  process.exit(1);
}

const categories = Object.fromEntries((await sql`select name, id from categories`).map(row => [row.name, row.id]));
const today = new Date(`${daysAgo(0)}T00:00:00Z`).getUTCDay();
const [north] = await sql`insert into chapters ${sql({ name: 'Test North', slug: 'test-north', area: 'North Delhi', meeting_day: (today + 6) % 7, meeting_time: '08:00', venue: 'Test Hall, Example Road' })} returning id`;
const [south] = await sql`insert into chapters ${sql({ name: 'Test South', slug: 'test-south', area: 'South Delhi', meeting_day: 5, meeting_time: '18:30', venue: 'Sample Banquet, Demo Street' })} returning id`;

async function add(name, values) {
  const { data, error } = await admin.createUser({ email: values.email, password, email_confirm: true });
  if (error) throw error;
  const [row] = await sql`insert into members ${sql({ name, auth_id: data.user.id, consent_at: new Date(), joined_on: daysAgo(400), ...values })} returning id`;
  return row.id;
}
const contact = (key, index) => ({ email: `${key}@example.com`, phone: `+9190000000${String(index).padStart(2, '0')}` });

await add('Vani Admin', { ...contact('admin', 99), is_admin: true });
const members = [];
for (const [index, [name, company, category, key]] of people.entries()) {
  members.push(await add(name, { ...contact(key, index), company, category_id: categories[category], chapter_id: north.id, renews_on: daysAgo(-20 - index * 25), plan: index % 3 ? 'arambh' : 'shubarambh', city: 'Rohini', keywords: `${category}, Delhi`, about: `${company} is a made-up business used for testing.`, ideal_referral: 'Owners of new shops and offices in north Delhi.', weekly_ask: 'An introduction to a school principal', weekly_ask_on: daysAgo(3) }));
}
const other = await add('Kabir Elsewhere', { ...contact('kabir', 50), company: 'Elsewhere Studio', category_id: categories.Photographer, chapter_id: south.id });
await sql`insert into jobs ${sql([{ member_id: members[0], job: 'head' }, { member_id: members[1], job: 'meetings' }, { member_id: members[2], job: 'visitors' }, { member_id: other, job: 'head' }])}`;

const someoneElse = index => { const n = upTo(members.length - 1); return members[n >= index ? n + 1 : n]; };
for (let week = 48; week >= 0; week--) {
  const held = daysAgo(week * 7 + 1);
  const open = week === 0;
  const [meeting] = await sql`insert into meetings ${sql({ chapter_id: north.id, held_on: held, start_time: '08:00', venue: 'Test Hall, Example Road', status: open ? 'planned' : 'submitted' })} returning id`;
  const closed = open ? null : meeting.id;
  if (!open) await sql`insert into attendance ${sql(members.map((member, index) => { const roll = chance() + (index === 9 && week < 5 ? -0.8 : 0) + (48 - week) / 400; return { meeting_id: meeting.id, member_id: member, mark: roll < 0.12 ? 'absent' : roll < 0.16 ? 'medical' : roll < 0.22 ? 'late' : roll < 0.28 ? 'substitute' : 'present' }; }))}`;
  for (const [index, member] of members.entries()) {
    if (index === 9 && week < 6) continue;
    if (chance() < 0.55) {
      const stage = upTo(4);
      const receiver = someoneElse(index);
      const [referral] = await sql`insert into referrals ${sql({ chapter_id: north.id, giver_id: member, receiver_id: receiver, contact_name: `Test Contact ${week}-${index}`, contact_phone: `+91800000${String(week * 10 + index).padStart(4, '0')}`, note: 'Needs a quote for a new office.', heat: 1 + upTo(5), stage, status: ['new', 'contacted', 'talking', 'won'][stage], given_on: held, status_at: held, meeting_id: closed })} returning id`;
      if (stage === 3) await sql`insert into business ${sql({ chapter_id: north.id, member_id: receiver, giver_id: member, referral_id: referral.id, kind: pick(['new', 'new', 'repeat', 'introduction']), amount: 1000 * (5 + upTo(120)), received_on: held, meeting_id: closed })}`;
    }
    if (chance() < 0.4) await sql`insert into one_to_ones ${sql({ chapter_id: north.id, member_id: member, other_id: someoneElse(index), invited_by: member, met_on: daysAgo(week * 7 + 1 + upTo(6)), place: 'Test Cafe', meeting_id: closed })} on conflict do nothing`;
  }
  for (let guest = upTo(4); guest > 0; guest--) {
    await sql`insert into visitors ${sql({ chapter_id: north.id, meeting_id: meeting.id, invited_by: pick(members), name: `Test Visitor ${week}-${guest}`, company: 'Visitor Traders', business_type: 'Trading', phone: `+91700000${String(week * 10 + guest).padStart(4, '0')}`, status: open ? pick(['invited', 'confirmed']) : pick(['attended', 'attended', 'missed', 'joined']), consent_at: new Date(), created_at: daysAgo(week * 7 + 5) })}`;
  }
}
console.log(`Added 12 made-up people. Sign in as admin@example.com (admin), asha@example.com (chapter head), bharat@example.com (meetings), charu@example.com (visitors) or dev@example.com (member), with the password ${password}`);
await sql.end();
