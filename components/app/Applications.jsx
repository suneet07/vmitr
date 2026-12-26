import Link from 'next/link';
import { applicationStatus, day } from '@/lib/app/format';
import { Card, Empty, Tabs, Tag } from './Bits';

/* The list of applications, for one chapter or for all of them */
export default function Applications({ rows, base, show, many }) {
  const open = rows.filter(row => ['new', 'recommended', 'approved'].includes(row.status));
  const list = show === 'closed' ? rows.filter(row => !open.includes(row)) : open;
  return (
    <>
      <Tabs items={[{ href: base, label: `Open ${open.length}`, on: show !== 'closed' }, { href: `${base}?show=closed`, label: `Closed ${rows.length - open.length}`, on: show === 'closed' }]} />
      <Card>{list.length ? <ul className="list">{list.map(row => (
        <li key={row.id}><div className="who"><h3><Link href={`/dashboard/chapter/${row.slug}/applications/${row.id}`}>{row.name}</Link></h3><p>{[row.company, row.category, many && row.chapter, day(row.on)].filter(Boolean).join(' · ')}</p></div><Tag kind={row.status === 'new' ? 'new' : row.status}>{applicationStatus[row.status]}</Tag></li>
      ))}</ul> : <Empty>{show === 'closed' ? 'No closed applications.' : 'No one is waiting. Share the application link to invite people.'}</Empty>}</Card>
    </>
  );
}
