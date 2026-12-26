import Link from 'next/link';
import { askHelper } from '../../actions/network';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Helper' };

export default async function Helper() {
  const { steps, ready, daily } = await load('/helper');
  return (
    <>
      <PageHead title="What to do next" />
      <Card title="From your own numbers">{steps.length ? <ul className="list">{steps.map(([title, text, href, label]) => <li key={title}><div className="who"><h3>{title}</h3><p>{text}</p></div><Link className="btn plain small" href={href}>{label}</Link></li>)}</ul> : <Empty>You are doing everything well. Nothing to suggest.</Empty>}</Card>
      <Card title="Ask a question">{ready ? <Form action={askHelper} submit="Ask" className="form answer"><Field label="For example: write me a one-minute introduction" hint={`Up to ${daily} questions a day. An AI (Claude) answers, and can be wrong. It sees your question and your own totals, never your contacts. Please leave out other people’s details.`} wide><textarea name="question" required maxLength={1000} /></Field></Form> : <p className="quiet">Questions are not switched on yet. The suggestions above come from your own numbers.</p>}</Card>
    </>
  );
}
