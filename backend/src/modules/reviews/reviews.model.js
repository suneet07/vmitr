import { sql } from '../../config/database.js';

/* The dates count up to, but not including, the first day of the next month */
export async function numbers(chapterId, month, next) {
  const within = column => sql`${sql(column)} >= ${month} and ${sql(column)} < ${next}`;
  const [row] = await sql`
    select
      (select count(*) from members where chapter_id = ${chapterId} and joined_on < ${next} and (left_on is null or left_on >= ${next}))::int as members,
      (select count(*) from members where chapter_id = ${chapterId} and ${within('joined_on')})::int as joined,
      (select count(*) from members where chapter_id = ${chapterId} and ${within('left_on')})::int as left,
      (select count(*) from meetings where chapter_id = ${chapterId} and status = 'submitted' and ${within('held_on')})::int as meetings,
      (select round(100.0 * count(*) filter (where a.mark in ('present', 'late', 'substitute')) / nullif(count(*), 0))
        from attendance a join meetings m on m.id = a.meeting_id
        where m.chapter_id = ${chapterId} and m.status = 'submitted' and ${within('m.held_on')})::int as attendance,
      (select count(*) from referrals where chapter_id = ${chapterId} and ${within('given_on')})::int as referrals,
      (select count(*) from referrals where chapter_id = ${chapterId} and stage = 3 and ${within('given_on')})::int as won,
      (select count(*) from one_to_ones where chapter_id = ${chapterId} and ${within('met_on')})::int as meets,
      (select count(*) from visitors v join meetings m on m.id = v.meeting_id
        where v.chapter_id = ${chapterId} and v.status in ('attended', 'joined') and ${within('m.held_on')})::int as visitors,
      (select coalesce(sum(hours), 0) from learning where chapter_id = ${chapterId} and ${within('learned_on')})::int as learning`;
  return row;
}

export const find = (chapterId, months) => sql`
  select * from reviews where chapter_id = ${chapterId} and month in ${sql(months)}`;

/* Returns nothing when the review is already closed */
export const save = async (chapterId, month, values) => (await sql`
  insert into reviews ${sql({ ...values, chapter_id: chapterId, month })}
  on conflict (chapter_id, month) do update set ${sql(values)} where reviews.closed_at is null returning month`)[0];

export const keepNumbers = values => sql.json(values);

export const reopen = (chapterId, month) => sql`
  update reviews set numbers = null, closed_by = null, closed_at = null where chapter_id = ${chapterId} and month = ${month}`;
