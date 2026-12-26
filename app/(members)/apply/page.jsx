import Link from 'next/link';
import Door from '@/components/app/Door';
import { load } from '@/lib/app/api';
import { time, weekdays } from '@/lib/app/format';

export const metadata = { title: 'Apply to join' };
export const dynamic = 'force-dynamic';

export default async function ChooseChapter() {
  const chapters = await load('/public/chapters');
  return (
    <Door title="Which chapter would you like to join?">
      <ul className="list" style={{ marginTop: 22 }}>{chapters.map(item => <li key={item.slug}><div className="who"><h2>{item.name}</h2><p>{[item.area, `${weekdays[item.meeting_day]}s at ${time(item.meeting_time)}`].filter(Boolean).join(' · ')}</p></div><Link className="btn" href={`/apply/${item.slug}`}>Apply</Link></li>)}</ul>
      {!chapters.length && <p style={{ marginTop: 18 }}>No chapter is open yet. Please check again soon.</p>}
    </Door>
  );
}
