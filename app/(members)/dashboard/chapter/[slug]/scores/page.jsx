import Link from 'next/link';
import { Card, Empty, PageHead } from '@/components/app/Bits';
import PrintButton from '@/components/app/PrintButton';
import { requireLeader } from '@/lib/app/auth';
import { number } from '@/lib/app/format';
import { bestStep, scoreParts, scores } from '@/lib/app/score';

export const metadata = { title: 'Participation scores' };

export default async function Scores({ params }) {
  const { slug } = await params;
  const { chapter } = await requireLeader(slug);
  const rows = (await scores({ chapter: chapter.id })).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return (
    <>
      <PageHead title="Participation scores"><PrintButton /></PageHead>
      <Card title="Last 6 months">{rows.length ? <div className="table"><table>
        <thead><tr><th>Member</th><th className="num">Score</th>{Object.values(scoreParts).map(part => <th className="num" key={part.label}>{part.label}</th>)}<th>Most to gain</th></tr></thead>
        <tbody>{rows.map(row => { const next = bestStep(row); return <tr key={row.id}><td><Link href={`/dashboard/members/${row.id}`}>{row.name}</Link></td><td className="num"><strong>{row.score}</strong></td>{row.parts.map(part => <td className="num" key={part.key}>{number(part.value)}{part.key === 'attendance' && '%'}</td>)}<td>{next.got < next.worth ? next.label : 'Nothing'}</td></tr>; })}</tbody>
      </table></div> : <Empty>No active members yet.</Empty>}</Card>
      <p className="quiet" style={{ marginTop: 16 }}>Only leaders see this list. Members see their own score. Newer members are measured on the time since they joined.</p>
    </>
  );
}
