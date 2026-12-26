import { notFound } from 'next/navigation';
import Presenter from '@/components/app/Presenter';
import { requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { addDays, day, longDay, number } from '@/lib/app/format';
import { isId } from '@/lib/app/forms';
import { goalsFor } from '@/lib/app/goals';
import { settings } from '@/lib/app/settings';

export const metadata = { title: 'Meeting presenter' };

/* Builds the slides from the agenda an admin set and from what members entered */
export default async function Present({ params }) {
  const { slug, id } = await params;
  const { chapter } = await requireLeader(slug);
  const [meeting] = isId(id) ? await sql`select * from meetings where id = ${id} and chapter_id = ${chapter.id}` : [];
  if (!meeting) notFound();
  const start = addDays(meeting.held_on, -365);
  const [{ agenda }, visitors, members, [speaker], [result], [week], news, goals] = await Promise.all([
    settings(),
    sql`select v.name, v.company, v.business_type, m.name as host from visitors v left join members m on m.id = v.invited_by where v.meeting_id = ${id} and v.status <> 'missed' order by v.name`,
    sql`select m.name, m.company, m.photo_id, m.ideal_referral, case when m.weekly_ask_on > india_today() - 14 then m.weekly_ask end as ask, k.name as category from members m left join categories k on k.id = m.category_id where m.chapter_id = ${chapter.id} and m.status = 'active' order by m.name`,
    sql`select m.name, m.company, m.photo_id, s.topic from speakers s join members m on m.id = s.member_id where s.meeting_id = ${id} and s.status <> 'declined'`,
    sql`select (select count(*) from referrals where chapter_id = ${chapter.id} and given_on >= ${start})::int as referrals, (select count(*) from one_to_ones where chapter_id = ${chapter.id} and met_on >= ${start})::int as meets, (select count(*) from visitors v join meetings w on w.id = v.meeting_id where v.chapter_id = ${chapter.id} and v.status in ('attended', 'joined') and w.held_on >= ${start})::int as visitors`,
    sql`select (select count(*) from referrals where chapter_id = ${chapter.id} and given_on > ${meeting.held_on}::date - 7 and given_on <= ${meeting.held_on})::int as referrals, (select count(*) from one_to_ones where chapter_id = ${chapter.id} and met_on > ${meeting.held_on}::date - 7 and met_on <= ${meeting.held_on})::int as meets`,
    sql`select title, body from news where (chapter_id = ${chapter.id} or chapter_id is null) and published_on > india_today() - 30 order by published_on desc limit 4`,
    goalsFor(chapter.id),
  ]);
  const face = person => person.photo_id && `/api/image/${person.photo_id}`;
  const make = {
    text: () => [{}],
    visitors: () => [visitors.length ? { list: visitors.map(row => ({ title: row.name, text: [row.company, row.business_type, row.host && `guest of ${row.host}`].filter(Boolean).join(', ') })) } : { text: 'No visitors today. Who can we invite next week?' }],
    members: () => members.map(row => ({ title: row.name, text: row.ask ? `This week I am looking for: ${row.ask}` : row.ideal_referral && `A good referral for me: ${row.ideal_referral}`, photo: face(row), list: [{ title: [row.company, row.category].filter(Boolean).join(', ') }] })),
    speaker: () => [speaker ? { title: speaker.name, text: speaker.topic || speaker.company, photo: face(speaker) } : { text: 'No speaker is planned today.' }],
    numbers: () => [{ numbers: [['referrals this week', number(week.referrals)], ['one-to-ones this week', number(week.meets)], ['referrals in 12 months', number(result.referrals)], ['one-to-ones in 12 months', number(result.meets)], ['visitors in 12 months', number(result.visitors)]], list: goals.filter(goal => !goal.member_id).map(goal => ({ title: `Goal by ${day(goal.to_on)}`, text: `${number(goal.done)} of ${number(goal.target)} ${{ referrals: 'referrals', meets: 'one-to-ones', visitors: 'visitors', learning: 'learning hours' }[goal.kind]}` })) }],
    news: () => (news.length ? news.map(row => ({ title: row.title, text: row.body })) : [{ text: 'No news this week.' }]),
  };
  const slides = agenda.flatMap(part => make[part.kind]().map(slide => ({ part: part.title, seconds: Math.round(part.minutes * 60), title: part.title, ...slide, text: slide.text || part.text })));
  slides.unshift({ part: longDay(meeting.held_on), title: chapter.name, text: longDay(meeting.held_on), seconds: 0 });
  return <Presenter slides={slides} back={`/dashboard/chapter/${slug}/meetings/${id}`} />;
}
