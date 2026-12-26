import 'server-only';
import { sql } from './db';
import { addDays, today } from './format';

/* The time ranges people can choose, each with the range just before it for comparison */
export const periods = { month: 'This month', half: 'Last 6 months', year: 'Last 12 months', all: 'All time' };

export function readPeriod(value) {
  const key = value in periods ? value : 'month';
  const now = today();
  const shift = months => new Date(Date.UTC(+now.slice(0, 4), +now.slice(5, 7) - 1 - months, 1)).toISOString().slice(0, 10);
  const back = { month: 0, half: 5, year: 11 }[key];
  if (back === undefined) return { key, from: '2000-01-01', to: now, before: null };
  /* "This month" is compared with the same days of last month, so the first week does not look like a drop */
  const from = shift(back);
  const start = shift(2 * back + 1);
  const end = addDays(start, Math.round((new Date(now) - new Date(from)) / 864e5));
  return { key, from, to: now, before: { from: start, to: key === 'month' && end >= from ? addDays(from, -1) : end, label: key === 'month' ? 'same days last month' : `the ${back + 1} months before` } };
}

/* Whose numbers: { member }, { chapter } or {} for all of Vmitr */
const mine = (who, column) => (who.member ? sql`and ${sql(column)} = ${who.member}` : who.chapter ? sql`and chapter_id = ${who.chapter}` : sql``);

export async function referralSteps(who, { from, to }) {
  const [row] = await sql`
    select count(*)::int as given, (count(*) filter (where stage >= 1))::int as contacted, (count(*) filter (where stage >= 2))::int as talking, (count(*) filter (where stage >= 3))::int as won
    from referrals where given_on between ${from} and ${to} ${mine(who, 'giver_id')}`;
  return row;
}

/* A group's total is only shown once three members have entered business, so nobody's amount can be worked out from it */
export async function businessTotals(who, range) {
  if (!range) return null;
  const [row] = await sql`
    select coalesce(sum(amount), 0)::bigint as total, count(distinct member_id)::int as people, count(*)::int as entries,
      coalesce(sum(amount) filter (where kind = 'new'), 0)::bigint as new, coalesce(sum(amount) filter (where kind = 'repeat'), 0)::bigint as repeat,
      coalesce(sum(amount) filter (where kind = 'introduction'), 0)::bigint as introduction,
      (count(distinct member_id) filter (where kind = 'new'))::int as new_people, (count(distinct member_id) filter (where kind = 'repeat'))::int as repeat_people,
      (count(distinct member_id) filter (where kind = 'introduction'))::int as introduction_people
    from business where received_on between ${range.from} and ${range.to} ${mine(who, 'member_id')}`;
  const kinds = ['new', 'repeat', 'introduction'];
  if (who.member) return { ...row, open: true, split: true, kinds };
  /* With one kind hidden it could still be found by subtraction, so the split is shown only when every used kind has three members */
  return { ...row, open: row.people >= 3, split: kinds.every(kind => row[`${kind}_people`] === 0 || row[`${kind}_people`] >= 3), kinds };
}

export async function attendanceByMonth(who) {
  return sql`
    with months as (select generate_series(date_trunc('month', india_today()) - interval '11 months', date_trunc('month', india_today()), interval '1 month')::date as month)
    select months.month, count(a.mark)::int as total, (count(a.mark) filter (where a.mark in ('present', 'late', 'substitute')))::int as came
    from months left join (
      select a.mark, m.held_on from attendance a join meetings m on m.id = a.meeting_id
      where m.status = 'submitted' ${who.member ? sql`and a.member_id = ${who.member}` : who.chapter ? sql`and m.chapter_id = ${who.chapter}` : sql``}
    ) a on date_trunc('month', a.held_on) = months.month
    group by months.month order by months.month`;
}

const oneToOnes = who => (who.member ? sql`and (member_id = ${who.member} or other_id = ${who.member})` : mine(who, 'member_id'));

export async function oneToOneCount(who, range) {
  if (!range) return null;
  const [{ count }] = await sql`select count(*)::int from one_to_ones where met_on between ${range.from} and ${range.to} ${oneToOnes(who)}`;
  return count;
}

/* Visitors count on the day of the meeting they came to */
const came = sql => sql`v.status in ('attended', 'joined')`;
export async function visitorCount(who, range) {
  if (!range) return null;
  const [{ count }] = await sql`
    select count(*)::int from visitors v join meetings m on m.id = v.meeting_id
    where ${came(sql)} and m.held_on between ${range.from} and ${range.to} ${who.member ? sql`and v.invited_by = ${who.member}` : who.chapter ? sql`and v.chapter_id = ${who.chapter}` : sql``}`;
  return count;
}

export async function visitorSteps(who, { from, to }) {
  const [row] = await sql`
    select count(*)::int as invited, (count(*) filter (where v.status <> 'invited' and (v.status <> 'missed' or v.consent_at is not null)))::int as confirmed,
      (count(*) filter (where ${came(sql)}))::int as attended, (count(*) filter (where v.status = 'joined'))::int as joined
    from visitors v where (v.created_at at time zone 'Asia/Kolkata')::date between ${from} and ${to} ${who.chapter ? sql`and v.chapter_id = ${who.chapter}` : sql``}`;
  return row;
}

/* Thirteen weeks, oldest first, for the dot columns */
export async function weekly(kind, who) {
  const days = kind === 'one-to-ones'
    ? sql`select met_on as d from one_to_ones where true ${oneToOnes(who)}`
    : sql`select m.held_on as d from visitors v join meetings m on m.id = v.meeting_id where ${came(sql)} ${who.member ? sql`and v.invited_by = ${who.member}` : who.chapter ? sql`and v.chapter_id = ${who.chapter}` : sql``}`;
  return sql`
    select (india_today() - 7 * n - 6)::date as week, count(x.d)::int as count
    from generate_series(12, 0, -1) n left join (${days}) x on x.d between india_today() - 7 * n - 6 and india_today() - 7 * n
    group by n order by n desc`;
}
