import Link from 'next/link';
import { answerConnection } from '../../actions/network';
import { Card, Empty, Face, PageHead, Reach, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { load } from '@/lib/app/api';
import { requireChapterMember } from '@/lib/app/auth';

export const metadata = { title: 'Connections' };

export default async function Connections() {
  const [me, rows] = await Promise.all([requireChapterMember(), load('/connections')]);
  const list = (title, people, empty, tools) => (people.length > 0 || empty) && (
    <Card title={title}>{people.length ? <ul className="list">{people.map(row => <li key={row.id}><Face person={row} /><div className="who"><h3><Link href={`/dashboard/members/${row.id}`}>{row.name}</Link></h3><p>{[row.company, row.category, row.chapter].filter(Boolean).join(' · ')}</p></div>{tools(row)}</li>)}</ul> : <Empty href="/dashboard/members" label="Find members">{empty}</Empty>}</Card>
  );
  const answer = (row, value, label, tone) => <Form action={answerConnection} className="buttons" submit={label} tone={tone} quiet><input type="hidden" name="member" value={row.id} /><input type="hidden" name="answer" value={value} /></Form>;
  return (
    <>
      <PageHead title="Connections"><Link className="btn" href="/dashboard/members">Find members</Link></PageHead>
      <p className="quiet" style={{ marginBottom: 16 }}>You are connected with everyone in {me.chapter} already. Connect with members of other chapters to pass them referrals and record one-to-ones.</p>
      {list('Waiting for your answer', rows.filter(row => !row.accepted && row.mine), null, row => <>{answer(row, 'yes', 'Accept', 'small')}{answer(row, 'no', 'Decline', 'plain small')}</>)}
      {list('In other chapters', rows.filter(row => row.accepted), 'No connections in other chapters yet. Open a member’s page and choose Connect.', row => <><Reach phone={row.phone} name={row.name} />{answer(row, 'no', 'Disconnect', 'plain small')}</>)}
      {list('Requests you sent', rows.filter(row => !row.accepted && !row.mine), null, row => <><Tag kind="waiting">Waiting</Tag>{answer(row, 'no', 'Take back', 'plain small')}</>)}
    </>
  );
}
