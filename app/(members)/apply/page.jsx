import Link from 'next/link';
import { notFound } from 'next/navigation';
import Door from '@/components/app/Door';
import { connected, sql } from '@/lib/app/db';
import { time, weekdays } from '@/lib/app/format';

export const metadata = { title: 'Apply to join' };
export const dynamic = 'force-dynamic';

export default async function ChooseChapter() {
  if (!connected) notFound();
  const chapters = await sql`select name, slug, area, meeting_day, meeting_time from chapters where active order by name`;
  return (
    <Door title="Which chapter would you like to join?">
      <ul className="list" style={{ marginTop: 22 }}>{chapters.map(item => <li key={item.slug}><div className="who"><h2>{item.name}</h2><p>{[item.area, `${weekdays[item.meeting_day]}s at ${time(item.meeting_time)}`].filter(Boolean).join(' · ')}</p></div><Link className="btn" href={`/apply/${item.slug}`}>Apply</Link></li>)}</ul>
      {!chapters.length && <p style={{ marginTop: 18 }}>No chapter is open yet. Please check again soon.</p>}
    </Door>
  );
}
