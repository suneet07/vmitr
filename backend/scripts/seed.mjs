/* Fills an empty database with made-up members, for trying things out. `npm run seed` signs everyone up with the password below.
   It refuses to run on a database that already has members. Without the secret key it adds the members but no logins. */
import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';
import { env } from '../src/config/env.js';

const password = 'vmitr-test-2026';
const sql = postgres(env.databaseUrl, { max: 1, prepare: false });
const { url, secretKey } = env.supabase;
const admin = secretKey && createClient(url, secretKey).auth.admin;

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
  if (process.argv.includes('--if-empty')) process.exit(0);
  console.error('This database already has members, so nothing was added.');
  process.exit(1);
}

const categories = Object.fromEntries((await sql`select name, id from categories`).map(row => [row.name, row.id]));
const today = new Date(`${daysAgo(0)}T00:00:00Z`).getUTCDay();
/* The two chapters and what they offer are Vmitr's own, from vmitr.com. The meeting days, times and venues are made up. */
const [region] = await sql`insert into regions ${sql({ name: 'Test Region North' })} returning id`;
const [north] = await sql`insert into chapters ${sql({ region_id: region.id, name: 'Arambh', slug: 'arambh', area: 'North West Delhi', meeting_day: (today + 6) % 7, meeting_time: '08:00', venue: 'Test Hall, Example Road' })} returning id`;
const [south] = await sql`insert into chapters ${sql({ name: 'Shubarambh', slug: 'shubarambh', meeting_day: 5, meeting_time: '18:30', venue: 'Sample Banquet, Demo Street' })} returning id`;

async function add(name, values) {
  const { data, error } = admin ? await admin.createUser({ email: values.email, password, email_confirm: true }) : {};
  if (error) throw error;
  const [row] = await sql`insert into members ${sql({ name, auth_id: data?.user.id ?? null, consent_at: new Date(), joined_on: daysAgo(400), ...values })} returning id`;
  return row.id;
}
const contact = (key, index) => ({ email: `${key}@example.com`, phone: `+9190000000${String(index).padStart(2, '0')}` });

await add('Vani Admin', { ...contact('admin', 99), is_admin: true });
const members = [];
for (const [index, [name, company, category, key]] of people.entries()) {
  members.push(await add(name, { ...contact(key, index), company, category_id: categories[category], chapter_id: north.id, renews_on: daysAgo(-20 - index * 25), city: 'Rohini', keywords: `${category}, Delhi`, about: `${company} is a made-up business used for testing.`, ideal_referral: 'Owners of new shops and offices in north Delhi.', weekly_ask: 'An introduction to a school principal', weekly_ask_on: daysAgo(3) }));
}
const other = await add('Kabir Elsewhere', { ...contact('kabir', 50), company: 'Elsewhere Studio', category_id: categories.Photographer, chapter_id: south.id });
await sql`insert into jobs ${sql([{ member_id: members[0], job: 'head' }, { member_id: members[1], job: 'meetings' }, { member_id: members[2], job: 'visitors' }, { member_id: other, job: 'head' }])}`;
const ravi = await add('Ravi Overseer', contact('ravi', 51));
const tara = await add('Tara Adviser', contact('tara', 52));
await sql`insert into region_managers ${sql({ member_id: ravi, region_id: region.id })}`;
await sql`insert into chapter_advisers ${sql({ member_id: tara, chapter_id: north.id })}`;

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

/* Versions 2 and 3: a little of everything. The fees are made up too; delete them before using this for real. */
const [asha, bharat, charu, dev, esha, farhan, gita, hari, isha, jatin] = members;
const one = async (table, row) => (await sql`insert into ${sql(table)} ${sql(row)} returning *`)[0];
await sql`update members set card_public = true where id in ${sql([asha, bharat, dev, other])}`;
await sql`update members set joined_on = ${daysAgo(20)} where id = ${isha}`;
await sql`delete from attendance a using meetings m where m.id = a.meeting_id and a.member_id = ${isha} and m.held_on < ${daysAgo(20)}`;
await sql`insert into jobs ${sql([{ member_id: esha, job: 'joining' }, { member_id: farhan, job: 'growth' }, { member_id: gita, job: 'page' }, { member_id: hari, job: 'money' }, { member_id: jatin, job: 'learning' }])}`;
await sql`update members set sponsor_id = ${asha} where id in ${sql([dev, isha])}`;
await sql`insert into chapters ${sql({ name: 'Test Chapter East', slug: 'test-chapter-east', region_id: region.id, stage: 'forming', starts_on: daysAgo(-60), meeting_day: 2, meeting_time: '08:00', venue: 'Sample Hall, Demo Lane' })}`;
await sql`insert into money_entries ${sql([['in', 5000, 'Collected for tea and the hall', 25], ['out', 3200, 'Hall rent', 20], ['out', 850, 'Tea and snacks', 6]].map(([direction, amount, what, days]) => ({ chapter_id: north.id, member_id: hari, direction, amount, what, happened_on: daysAgo(days) })))}`;
await sql`insert into library ${sql([{ title: 'How a weekly meeting runs', about: 'A made-up example of a link for every member.', audience: 'everyone', link: 'https://example.com/meeting', chapter_id: null }, { title: 'Plan for the next quarter', about: 'A made-up example for leaders.', audience: 'leaders', link: 'https://example.com/plan', chapter_id: north.id }])}`;
const about = {
  [north.id]: 'For individuals and small business owners looking to build a strong foundation in referral marketing and professional networking.\n\nMembers get the referral dashboard, a basic marketing toolkit, offline meetups and networking events, community webinars and seminars, a place in the member directory, the WhatsApp group and a monthly business insights newsletter.',
  [south.id]: 'For agencies and professional marketers who need full-scale tools and elevated support to scale their referral performance.\n\nMembers get everything in Arambh, plus advanced analytics, a dedicated account manager, priority offline meetups and VIP events, a premium marketing suite, business spotlight and featured listings, 1-on-1 business consultation and priority customer support.',
};
for (const [id, text] of Object.entries(about)) await sql`update chapters set about = ${text} where id = ${id}`;
await sql`insert into fees ${sql([{ kind: 'joining', years: 1, amount: 1000 }, { kind: 'joining', years: 2, amount: 1800 }, { kind: 'renewal', years: 1, amount: 900 }, { kind: 'renewal', years: 2, amount: 1700 }, { kind: 'late', years: 1, amount: 100 }])}`;
const person = (name, key, index) => ({ name, company: `${name.split(' ')[1]} Test Works`, email: `${key}@example.com`, phone: `+9160000000${String(index).padStart(2, '0')}`, about: 'A made-up business that wants to join.', chapter_id: north.id });
await one('applications', { ...person('Lata Applicant', 'lata', 1), category_id: categories.Architect, referred_by: dev, track_code: 'test-application-lata' });
await one('applications', { ...person('Mohan Applicant', 'mohan', 2), category_id: categories.Dentist, status: 'recommended', note: 'Met them twice. A good fit.', track_code: 'test-application-mohan' });
const nina = await one('applications', { ...person('Nina Applicant', 'nina', 3), category_id: categories.Insurance, status: 'approved', track_code: 'test-application-nina' });
await one('payments', { kind: 'joining', application_id: nina.id, chapter_id: north.id, label: 'Vmitr membership, 1 year', years: 1, amount: 1000, total: 1000 });
const mixer = await one('events', { title: 'Evening for all chapters', about: 'Meet members of the other chapter over tea.', place: 'Sample Banquet, Demo Street', held_on: daysAgo(-18), start_time: '18:30', seats: 40, learning_hours: 1 });
const workshop = await one('events', { title: 'Workshop: a clear introduction', about: 'Bring your one-minute introduction. We work on it together.', place: 'Test Hall, Example Road', held_on: daysAgo(-9), start_time: '17:00', seats: 20, price: 200, learning_hours: 2 });
const past = await one('events', { title: 'New year business breakfast', place: 'Test Hall, Example Road', held_on: daysAgo(12), start_time: '08:30', learning_hours: 1 });
await sql`insert into bookings ${sql([{ event_id: mixer.id, member_id: asha, came: false }, { event_id: mixer.id, member_id: other, came: false }, { event_id: past.id, member_id: dev, came: true }, { event_id: past.id, member_id: bharat, came: true }])}`;
await sql`insert into learning ${sql([dev, bharat].map(member_id => ({ chapter_id: north.id, member_id, kind: 'event', title: past.title, hours: 1, learned_on: past.held_on, source: `event:${past.id}:${member_id}` })))}`;
await sql`insert into learning ${sql(members.slice(0, 7).map((member_id, index) => ({ chapter_id: north.id, member_id, kind: pick(['book', 'podcast', 'workshop']), title: `Test learning ${index + 1}`, hours: 1 + upTo(5), learned_on: daysAgo(20 + index * 9) })))}`;
await sql`insert into testimonials ${sql([{ from_id: asha, to_id: dev, text: 'The panels on our office went up in two days, and the bill has halved. A made-up example of a testimonial.' }, { from_id: dev, to_id: asha, text: 'Clear drawings and on time. Also made up.' }, { from_id: dev, to_id: hari, text: '' }])}`;
await sql`insert into connections ${sql([{ asked_by: other, asked: asha, accepted: true }, { asked_by: other, asked: dev, accepted: false }])}`;
await sql`insert into goals ${sql([{ chapter_id: north.id, member_id: null, kind: 'referrals', target: 90, from_on: daysAgo(60), to_on: daysAgo(-30) }, { chapter_id: north.id, member_id: null, kind: 'visitors', target: 30, from_on: daysAgo(60), to_on: daysAgo(-30) }, { chapter_id: north.id, member_id: dev, kind: 'meets', target: 12, from_on: daysAgo(60), to_on: daysAgo(-30) }])}`;
await sql`insert into mentoring ${sql({ chapter_id: north.id, mentee_id: isha, mentor_id: dev, started_on: daysAgo(18), done: [1, 2] })}`;
const [soon] = await sql`insert into meetings ${sql({ chapter_id: north.id, held_on: daysAgo(-6), start_time: '08:00', venue: 'Test Hall, Example Road' })} returning id`;
await sql`insert into speakers ${sql({ meeting_id: soon.id, member_id: dev, topic: '' })}`;
await sql`insert into news ${sql([{ chapter_id: north.id, title: 'Our meeting hall has a new entrance', body: 'Please use the side gate from next week. This is made-up news.', is_public: false }, { chapter_id: null, title: 'An evening for all chapters', body: 'Both chapters meet for one evening. Book your place under Events. This is made-up news.', is_public: true }])}`;
const club = await one('groups', { name: 'Exporters', about: 'For members who sell outside India.', created_by: bharat });
await sql`insert into group_members ${sql([{ group_id: club.id, member_id: bharat, state: 'in', is_owner: true }, { group_id: club.id, member_id: dev, state: 'in', is_owner: false }, { group_id: club.id, member_id: other, state: 'asked', is_owner: false }])}`;
await sql`insert into posts ${sql([{ group_id: club.id, member_id: bharat, body: 'Does anyone know a good shipping agent for small parcels?' }, { group_id: club.id, member_id: dev, body: 'Yes, I will introduce you tomorrow.', at: new Date(Date.now() + 1000) }])}`;
await sql`insert into messages ${sql([{ from_id: asha, to_id: dev, body: 'Could you speak at the meeting next week?' }])}`;
const course = await one('courses', { title: 'Your first month at Vmitr', about: 'What to do in your first four meetings.', hours: 1 });
await sql`insert into lessons ${sql([['A one-minute introduction', 'Say who you are, whom you help and what a good referral looks like.\n\nWrite it down. Read it aloud and time it.'], ['A good one-to-one', 'Meet for half an hour. Give each person the same time. End by naming one introduction you can make.'], ['Passing a referral', 'Ask your contact first. Add the referral on the same day, with what they need.']].map(([title, body], index) => ({ course_id: course.id, position: index + 1, title, body })))}`;
const lead = await one('courses', { title: 'Running the weekly meeting', about: 'For meeting leads and chapter heads.', job: 'meetings', hours: 1 });
await sql`insert into lessons ${sql([{ course_id: lead.id, position: 1, title: 'Before, during and after', body: 'Open the presenter before people arrive. Take attendance while members introduce themselves. Submit the meeting the same day.' }])}`;
await sql`insert into course_assignments ${sql([{ course_id: course.id, member_id: dev, due_on: daysAgo(-10), assigned_by: jatin }, { course_id: lead.id, member_id: bharat, due_on: daysAgo(-14), assigned_by: jatin }])}`;
await sql`update meetings set learning_topic = 'Asking for a clear referral' where id = ${soon.id}`;
await sql`insert into feedback ${sql([{ member_id: bharat, score: 5, comment: 'I got two good customers this year. (made up)' }, { member_id: charu, score: 3, comment: 'More visitors, please. (made up)' }])}`;

console.log(!admin ? 'Added 14 made-up people without logins, because there is no secret key.' : `Added 14 made-up people. Sign in as admin@example.com (admin), ravi@example.com (regional manager), tara@example.com (chapter adviser), asha@example.com (chapter head), bharat@example.com (meetings), charu@example.com (visitors), esha@example.com (membership), farhan@example.com (growth), gita@example.com (public page), hari@example.com (treasurer), jatin@example.com (education), kabir@example.com (head of the other chapter) or dev@example.com (member), with the password ${password}`);
await sql.end();
