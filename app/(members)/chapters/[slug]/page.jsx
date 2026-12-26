import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Face } from '@/components/app/Bits';
import { connected, sql } from '@/lib/app/db';
import { day, plural, time, weekdays } from '@/lib/app/format';

export const dynamic = 'force-dynamic';

const find = cache(async slug => (connected ? (await sql`select c.*, (select count(*)::int from members where chapter_id = c.id and status = 'active') as size from chapters c where slug = ${slug} and active`)[0] : null));

export async function generateMetadata({ params }) {
  const chapter = await find((await params).slug);
  return chapter ? { title: `Vmitr ${chapter.name}`, description: `Meet the ${chapter.name} chapter of Vmitr.`, robots: { index: true, follow: true } } : {};
}

/* A chapter's public page. Only members who made their contact card public are named. */
export default async function PublicChapter({ params }) {
  const { slug } = await params;
  const chapter = await find(slug);
  if (!chapter) notFound();
  const [people, news] = await Promise.all([
    sql`select m.id, m.name, m.company, m.photo_id, m.invite_code, k.name as category from members m left join categories k on k.id = m.category_id where m.chapter_id = ${chapter.id} and m.status = 'active' and m.card_public order by m.name`,
    sql`select * from news where is_public and (chapter_id = ${chapter.id} or chapter_id is null) order by published_on desc, title limit 6`,
  ]);
  return (
    <>
      <header className="bar public"><a className="brand" href="/"><img src="/img/logo.png" alt="Vmitr" width="85" height="46" /></a><span /><div className="you"><a className="btn plain small" href={`/apply/${slug}`}>Apply to join</a></div></header>
      <main>
        <div className="grid">
          <section className="card next w7"><span>{[`Vmitr chapter`, chapter.area].filter(Boolean).join(', ')}</span><h1>{chapter.name}</h1><p>{weekdays[chapter.meeting_day]}s at {time(chapter.meeting_time)}, {chapter.venue}</p><div className="buttons"><a className="btn" href={`/visit/${slug}`}>Visit a meeting</a>{chapter.map_link && <a className="btn" href={chapter.map_link} target="_blank" rel="noopener">See the map</a>}</div></section>
          <section className="card w5"><header><h2>About the chapter</h2></header><p className="said">{chapter.about || 'Local business owners who meet every week and introduce each other to new customers.'}</p><p className="quiet" style={{ marginTop: 14 }}>{plural(chapter.size, 'member')}. Each type of business has one member.</p></section>
          {people.length > 0 && <section><h2 style={{ margin: '14px 0' }}>Members</h2><div className="people">{people.map(person => <a className="card" key={person.id} href={`/card/${person.invite_code}`}><div className="top"><Face person={person} /><div><h3>{person.name}</h3><p className="quiet">{[person.company, person.category].filter(Boolean).join(' · ')}</p></div></div></a>)}</div></section>}
          {news.length > 0 && <div className="people">{news.map(item => <section className="card" key={item.id}><header><h2>{item.title}</h2><small>{day(item.published_on)}</small></header><p className="said">{item.body}</p></section>)}</div>}
        </div>
      </main>
    </>
  );
}
