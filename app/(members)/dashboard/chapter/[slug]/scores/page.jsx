import Link from 'next/link';
import { Card, Empty, PageHead } from '@/components/app/Bits';
import PrintButton from '@/components/app/PrintButton';
import Table from '@/components/app/Table';
import { at, load } from '@/lib/app/api';
import { number } from '@/lib/app/format';

export const metadata = { title: 'Participation scores' };

export default async function Scores({ params }) {
  const { slug } = await params;
  const { parts, rows } = await load(at`/chapters/${slug}/scores`);
  return (
    <>
      <PageHead title="Participation scores"><PrintButton /></PageHead>
      <Card title="Last 6 months">{rows.length ? <Table>
        <thead><tr><th>Member</th><th className="num">Score</th>{Object.values(parts).map(part => <th className="num" key={part.label}>{part.label}</th>)}<th>Most to gain</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}><td><Link href={`/dashboard/members/${row.id}`}>{row.name}</Link></td><td className="num"><strong>{row.score}</strong></td>{row.parts.map(part => <td className="num" key={part.key}>{number(part.value)}{part.key === 'attendance' && '%'}</td>)}<td>{row.next.got < row.next.worth ? row.next.label : 'Nothing'}</td></tr>)}</tbody>
      </Table> : <Empty>No active members yet.</Empty>}</Card>
      <p className="quiet" style={{ marginTop: 16 }}>Only leaders see this list. Members see their own score. Newer members are measured on the time since they joined.</p>
    </>
  );
}
