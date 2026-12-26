import { Card, Empty, PageHead } from '@/components/app/Bits';
import CopyButton from '@/components/app/CopyButton';
import { requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { plural, whatsappTo } from '@/lib/app/format';
import { siteUrl } from '@/lib/app/people';

export const metadata = { title: 'Open categories' };

export default async function Open({ params }) {
  const { slug } = await params;
  const { chapter } = await requireLeader(slug, 'growth');
  const rows = await sql`select k.name, k.family, (select string_agg(m.name, ', ') from members m where m.category_id = k.id and m.chapter_id = ${chapter.id} and m.status <> 'left') as people from categories k where k.active order by k.name`;
  const families = Object.values(Object.groupBy(rows, row => row.family || 'Other')).map(list => ({ name: list[0].family || 'Other', open: list.filter(row => !row.people), taken: list.filter(row => row.people) })).sort((a, b) => (a.name === 'Other') - (b.name === 'Other') || b.taken.length - a.taken.length);
  const invite = category => `Our Vmitr chapter, ${chapter.name}, is looking for a member in this business: ${category}. Come and visit a meeting: ${siteUrl()}/visit/${slug}`;
  return (
    <>
      <PageHead title="Open categories" />
      <p className="quiet" style={{ marginBottom: 16 }}>Related businesses pass each other the most referrals. Groups where the chapter already has members come first.</p>
      {families.map(family => <Card key={family.name} title={family.name} action={<span className="quiet">{plural(family.taken.length, 'member')}, {family.open.length} open</span>}>
        {family.taken.length > 0 && <p className="quiet" style={{ marginBottom: 12 }}>Here already: {family.taken.map(row => `${row.people} (${row.name})`).join(', ')}</p>}
        {family.open.length ? <ul className="list">{family.open.map(row => <li key={row.name}><div className="who"><h3>{row.name}</h3></div><a className="btn plain small" href={whatsappTo('', invite(row.name))} target="_blank" rel="noopener">Ask on WhatsApp</a><CopyButton text={invite(row.name)} label="Copy the message" /></li>)}</ul> : <Empty>Every category here is filled.</Empty>}
      </Card>)}
    </>
  );
}
