import Link from 'next/link';
import { emailMembers } from '../../../actions/office';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import EmailPicker from '@/components/app/EmailPicker';
import Form from '@/components/app/Form';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { jobNames, moment } from '@/lib/app/format';
import { mailReady } from '@/lib/app/mail';

export const metadata = { title: 'Email members' };

export default async function EmailMembers() {
  await requireAdmin();
  const [people, chapters, earlier] = await Promise.all([
    sql`select m.id, m.name, m.status, m.chapter_id, c.name as chapter, m.renews_on - india_today() as days, array(select job from jobs where member_id = m.id) as jobs from members m left join chapters c on c.id = m.chapter_id where m.email is not null and m.status <> 'left' order by m.name`,
    sql`select id, name from chapters order by name`,
    sql`select g.*, m.name, (select count(*)::int from emails where mailing_id = g.id and status = 'sent') as sent, (select count(*)::int from emails where mailing_id = g.id and status = 'failed') as failed from mailings g left join members m on m.id = g.member_id order by g.created_at desc limit 30`,
  ]);
  return (
    <>
      <PageHead title="Email members" />
      {!mailReady && <p className="ask" style={{ marginBottom: 16 }}>No sending service is set up yet. Emails are written to the email log, but nothing is sent.</p>}
      <Card><Form action={emailMembers} submit="Send" clear>
        <EmailPicker people={people} chapters={chapters} jobs={jobNames} />
        <Field label="Subject" wide><input name="subject" required maxLength={200} /></Field>
        <Field label="Message" hint="{name} becomes each person’s name." wide><textarea name="body" required maxLength={8000} rows={8} defaultValue={'Hello {name},\n\n'} /></Field>
        <Field label="Files (up to 5, 3 MB in all)" wide><input type="file" name="files" multiple /></Field>
      </Form></Card>
      <Card title="Sent before" action={<Link href="/dashboard/admin/emails">Email log</Link>}>{earlier.length ? <ul className="list">{earlier.map(row => <li key={row.id}><div className="who"><h3>{row.subject}</h3><p>{[row.audience, `by ${row.name}`, moment(row.created_at)].join(' · ')}</p></div><small>{mailReady ? `${row.sent} sent${row.failed ? `, ${row.failed} failed` : ''}` : 'Test only'}</small></li>)}</ul> : <Empty>Nothing yet.</Empty>}</Card>
    </>
  );
}
