import Link from 'next/link';
import { Empty, Face, PageHead, Reach } from '@/components/app/Bits';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Members' };

export default async function Members({ searchParams }) {
  const query = await searchParams;
  const { words, chapters, rows } = await load('/members', query);
  return (
    <>
      <PageHead title="Members" />
      <form className="search" role="search">
        <input type="search" name="q" defaultValue={words} placeholder="Name, business, category or area" aria-label="Search members" />
        <select name="chapter" defaultValue={query.chapter ?? ''} aria-label="Chapter"><option value="">All chapters</option>{chapters.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select>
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
