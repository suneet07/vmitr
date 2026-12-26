import { sql } from '../../config/database.js';

export const comingTalks = memberId => sql`
  select s.*, m.held_on from speakers s join meetings m on m.id = s.meeting_id
  where s.member_id = ${memberId} and m.status = 'planned' and m.held_on >= india_today() order by m.held_on`;

export const ofMeeting = async meetingId => (await sql`
  select m.name, m.company, m.photo_id, s.topic from speakers s join members m on m.id = s.member_id
  where s.meeting_id = ${meetingId} and s.status <> 'declined'`)[0];

export const plan = chapterId => sql`
  select m.id, m.held_on, s.member_id, s.topic, s.status from meetings m left join speakers s on s.meeting_id = m.id
  where m.chapter_id = ${chapterId} and m.status = 'planned' and m.held_on >= india_today() order by m.held_on`;

/* Members who have not spoken yet, or not for the longest time, come first */
export const candidates = chapterId => sql`
  select p.id, p.name, (
    select max(m.held_on) from speakers s join meetings m on m.id = s.meeting_id
    where s.member_id = p.id and m.status = 'submitted') as last
  from members p where p.chapter_id = ${chapterId} and p.status = 'active' order by last nulls first, p.name`;

export const find = async meetingId => (await sql`select member_id from speakers where meeting_id = ${meetingId}`)[0];

export const ask = (meetingId, memberId, topic) => sql`
  insert into speakers ${sql({ meeting_id: meetingId, member_id: memberId, topic })}
  on conflict (meeting_id) do update set member_id = excluded.member_id, topic = excluded.topic, status = 'asked'`;

export const saveTopic = (meetingId, topic) => sql`update speakers set topic = ${topic} where meeting_id = ${meetingId}`;
export const remove = meetingId => sql`delete from speakers where meeting_id = ${meetingId}`;

export const answer = async (meetingId, memberId, { status, topic }) => (await sql`
  update speakers s set status = ${status}, topic = ${topic} from meetings m
  where m.id = s.meeting_id and s.meeting_id = ${meetingId} and s.member_id = ${memberId} and m.status = 'planned'
  returning s.meeting_id`)[0];
