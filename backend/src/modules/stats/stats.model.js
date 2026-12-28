import { sql } from '../../config/database.js';

/* Every function takes `who`, whose numbers to count: { member }, { chapter }, { chapters } or {} for all of Vmitr */
const inChapters = (who, column) => {
  if (who.chapters) return sql`and ${column} in ${sql(who.chapters)}`;
  return who.chapter ? sql`and ${column} = ${who.chapter}` : sql``;
};
const mine = (who, column) => {
  if (who.member) return sql`and ${sql(column)} = ${who.member}`;
  return inChapters(who, sql`chapter_id`);
};

export const referralSteps = async (who, { from, to }) => (await sql`
  select count(*)::int as given, (count(*) filter (where stage >= 1))::int as contacted,
    (count(*) filter (where stage >= 2))::int as talking, (count(*) filter (where stage >= 3))::int as won
  from referrals where given_on between ${from} and ${to} ${mine(who, 'giver_id')}`)[0];

export const business = async (who, { from, to }) => (await sql`
  select coalesce(sum(amount), 0)::bigint as total, count(distinct member_id)::int as people,
    coalesce(sum(amount) filter (where kind = 'new'), 0)::bigint as new,
    coalesce(sum(amount) filter (where kind = 'repeat'), 0)::bigint as repeat,
    coalesce(sum(amount) filter (where kind = 'introduction'), 0)::bigint as introduction,
    (count(distinct member_id) filter (where kind = 'new'))::int as new_people,
    (count(distinct member_id) filter (where kind = 'repeat'))::int as repeat_people,
    (count(distinct member_id) filter (where kind = 'introduction'))::int as introduction_people
  from business where received_on between ${from} and ${to} ${mine(who, 'member_id')}`)[0];

/* Whether any of these chapters has one or two members with business. Its total could be found by subtracting the others. */
export const hasSmallGroup = async (chapters, { from, to }) => (await sql`
  select from business where received_on between ${from} and ${to} and chapter_id in ${sql(chapters)}
  group by chapter_id having count(distinct member_id) < 3 limit 1`).length > 0;

export const attendanceByMonth = who => sql`
  with months as (
    select generate_series(date_trunc('month', india_today()) - interval '11 months', date_trunc('month', india_today()), interval '1 month')::date as month)
  select months.month, count(a.mark)::int as total,
    (count(a.mark) filter (where a.mark in ('present', 'late', 'substitute')))::int as came
  from months left join (
    select a.mark, m.held_on from attendance a join meetings m on m.id = a.meeting_id
    where m.status = 'submitted'
      ${who.member ? sql`and a.member_id = ${who.member}` : inChapters(who, sql`m.chapter_id`)}
  ) a on date_trunc('month', a.held_on) = months.month
  group by months.month order by months.month`;

export const oneToOnes = async (who, { from, to }) => (await sql`
  select count(*)::int as count from one_to_ones where met_on between ${from} and ${to}
    ${who.member ? sql`and (member_id = ${who.member} or other_id = ${who.member})` : mine(who, 'member_id')}`)[0].count;

/* Visitors count on the day of the meeting they came to */
export const visitors = async (who, { from, to }) => (await sql`
  select count(*)::int as count from visitors v join meetings m on m.id = v.meeting_id
  where v.status in ('attended', 'joined') and m.held_on between ${from} and ${to}
    ${who.member ? sql`and v.invited_by = ${who.member}` : inChapters(who, sql`v.chapter_id`)}`)[0].count;

export const visitorSteps = async (who, { from, to }) => (await sql`
  select count(*)::int as invited,
    (count(*) filter (where v.status <> 'invited' and (v.status <> 'missed' or v.consent_at is not null)))::int as confirmed,
    (count(*) filter (where v.status in ('attended', 'joined')))::int as attended,
    (count(*) filter (where v.status = 'joined'))::int as joined
  from visitors v where (v.created_at at time zone 'Asia/Kolkata')::date between ${from} and ${to}
    ${inChapters(who, sql`v.chapter_id`)}`)[0];
