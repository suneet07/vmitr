import Link from 'next/link';
import { emailMembers } from '../../../actions/office';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import EmailPicker from '@/components/app/EmailPicker';
import Form from '@/components/app/Form';
import { load } from '@/lib/app/api';
import { moment } from '@/lib/app/format';

export const metadata = { title: 'Email members' };

export default async function EmailMembers() {
  const { ready, people, chapters, jobs, earlier } = await load('/admin/mailings');
  return (
    <>
      <PageHead title="Email members" />
      {!ready && <p className="ask" style={{ marginBottom: 16 }}>No sending service is set up yet. Emails are written to the email log, but nothing is sent.</p>}
      <Card><Form action={emailMembers} submit="Send" clear>
        <EmailPicker people={people} chapters={chapters} jobs={jobs} />
        <Field label="Subject" wide><input name="subject" required maxLength={200} /></Field>
        <Field label="Message" hint="{name} becomes each person’s name." wide><textarea name="body" required maxLength={8000} rows={8} defaultValue={'Hello {name},\n\n'} /></Field>
        <Field label="Files (up to 5, 3 MB in all)" wide><input type="file" name="files" multiple /></Field>
      </Form></Card>
      <Card title="Sent before" action={<Link href="/dashboard/admin/emails">Email log</Link>}>{earlier.length ? <ul className="list">{earlier.map(row => <li key={row.id}><div className="who"><h3>{row.subject}</h3><p>{[row.audience, `by ${row.name}`, moment(row.created_at)].join(' · ')}</p></div><small>{ready ? `${row.sent} sent${row.failed ? `, ${row.failed} failed` : ''}` : 'Test only'}</small></li>)}</ul> : <Empty>Nothing yet.</Empty>}</Card>
    </>
  );
}
