import Link from 'next/link';
import { dailyNow } from '../../../actions/office';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { load } from '@/lib/app/api';
import { moment } from '@/lib/app/format';

export const metadata = { title: 'Email log' };
const labels = { sent: ['won', 'Sent'], test: ['', 'Test, not sent'], failed: ['late', 'Not sent'] };

export default async function EmailLog({ searchParams }) {
  const { ready, page, more, rows } = await load('/admin/emails', await searchParams);
  return (
    <>
      <PageHead title="Email log"><Form action={dailyNow} className="buttons" submit="Run today’s reminders now" tone="plain" /></PageHead>
      <p className="ask" style={{ marginBottom: 16 }}>{ready ? 'Reminders go out every morning at 8. ' : 'Test mode: no sending service is set up, so these emails were written but not sent. '}Private links for passwords are never kept here.</p>
      <Card>{rows.length ? <ul className="list">{rows.map(row => <li key={row.id}><details className="who"><summary><strong>{row.subject}</strong><br /><small>{[row.to_email, row.title, moment(row.at)].join(' · ')}</small></summary><p className="said" style={{ marginTop: 10 }}>{row.body}</p></details><Tag kind={labels[row.status][0]}>{labels[row.status][1]}</Tag></li>)}</ul> : <Empty>No emails yet.</Empty>}
        <p className="buttons" style={{ marginTop: 16 }}>{page > 1 && <Link className="btn plain small" href={`/dashboard/admin/emails?page=${page - 1}`}>Newer</Link>}{more && <Link className="btn plain small" href={`/dashboard/admin/emails?page=${page + 1}`}>Older</Link>}</p></Card>
    </>
  );
}
