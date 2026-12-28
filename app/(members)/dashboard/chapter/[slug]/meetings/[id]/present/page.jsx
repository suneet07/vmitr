import Presenter from '@/components/app/Presenter';
import { at, load } from '@/lib/app/api';
import { day, longDay, number } from '@/lib/app/format';

export const metadata = { title: 'Meeting presenter' };

/* Builds the slides from the agenda an admin set and from what members entered */
export default async function Present({ params }) {
  const { slug, id } = await params;
  const { chapter, held_on: date, agenda, visitors, members, speaker, year, week, news, goals, learning_topic: topic } = await load(at`/chapters/${slug}/meetings/${id}/presentation`);
  const face = person => person.photo_id && `/api/image/${person.photo_id}`;
  const make = {
    text: () => [{}],
    learning: () => [topic ? { text: topic } : {}],
    visitors: () => [visitors.length ? { list: visitors.map(row => ({ title: row.name, text: [row.company, row.business_type, row.host && `guest of ${row.host}`].filter(Boolean).join(', ') })) } : { text: 'No visitors today. Who can we invite next week?' }],
    members: () => members.map(row => ({ title: row.name, text: row.ask ? `This week I am looking for: ${row.ask}` : row.ideal_referral && `A good referral for me: ${row.ideal_referral}`, photo: face(row), list: [{ title: [row.company, row.category].filter(Boolean).join(', ') }] })),
    speaker: () => [speaker ? { title: speaker.name, text: speaker.topic || speaker.company, photo: face(speaker) } : { text: 'No speaker is planned today.' }],
    numbers: () => [{ numbers: [['referrals this week', number(week.referrals)], ['one-to-ones this week', number(week.meets)], ['referrals in 12 months', number(year.referrals)], ['one-to-ones in 12 months', number(year.meets)], ['visitors in 12 months', number(year.visitors)]], list: goals.map(goal => ({ title: `Goal by ${day(goal.to_on)}`, text: `${number(goal.done)} of ${number(goal.target)} ${{ referrals: 'referrals', meets: 'one-to-ones', visitors: 'visitors', learning: 'learning hours' }[goal.kind]}` })) }],
    news: () => (news.length ? news.map(row => ({ title: row.title, text: row.body })) : [{ text: 'No news this week.' }]),
  };
  const slides = agenda.flatMap(part => make[part.kind]().map(slide => ({ part: part.title, seconds: Math.round(part.minutes * 60), title: part.title, ...slide, text: slide.text || part.text })));
  slides.unshift({ part: longDay(date), title: chapter.name, text: longDay(date), seconds: 0 });
  return <Presenter slides={slides} back={`/dashboard/chapter/${slug}/meetings/${id}`} />;
}
