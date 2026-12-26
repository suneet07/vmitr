import Link from 'next/link';
import { Empty, Face, PageHead, Reach } from '@/components/app/Bits';
import { requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';

export const metadata = { title: 'Members' };

export default async function Members({ searchParams }) {
  await requireMember();
  const { q = '', chapter = '' } = await searchParams;
  const words = String(q).trim().slice(0, 80);
  const chapters = await sql`select slug, name from chapters where active order by name`;
  /* Finds part of a word, and words spelled a little differently */
  const like = `%${words.replace(/[\\%_]/g, '\\$&')}%`;
  const all = sql`concat_ws(' ', m.name, m.company, k.name, m.keywords, m.city)`;
  const rows = await sql`
    select m.id, m.name, m.company, m.phone, m.photo_id, m.city, m.weekly_ask, k.name as category, c.name as chapter
    from members m join chapters c on c.id = m.chapter_id left join categories k on k.id = m.category_id
    where m.status = 'active' ${chapter ? sql`and c.slug = ${String(chapter)}` : sql``}
      ${words ? sql`and (${all} ilike ${like} or word_similarity(${words}, ${all}) > 0.4)` : sql``}
    order by ${words ? sql`(${all} ilike ${like}) desc, word_similarity(${words}, ${all}) desc,` : sql``} m.name limit 120`;
  return (
    <>
      <PageHead title="Members" />
      <form className="search" role="search">
        <input type="search" name="q" defaultValue={words} placeholder="Name, business, category or area" aria-label="Search members" />
        <select name="chapter" defaultValue={chapter} aria-label="Chapter"><option value="">All chapters</option>{chapters.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select>
        <button className="btn">Search</button>
      </form>
      {rows.length ? (
        <div className="people">{rows.map(row => (
          <article className="card" key={row.id}>
            <div className="top"><Face person={row} /><div><Link href={`/dashboard/members/${row.id}`}>{row.name}</Link><p className="quiet">{row.company || row.category}</p></div></div>
            <p className="quiet">{[row.company && row.category, row.chapter, row.city].filter(Boolean).join(' · ')}</p>
            {row.weekly_ask && <p className="ask">{row.weekly_ask}</p>}
            <Reach phone={row.phone} name={row.name} />
          </article>
        ))}</div>
      ) : <Empty href="/dashboard/members" label="Show everyone">No member matches “{words}”. Try a shorter word or another chapter.</Empty>}
    </>
  );
}
