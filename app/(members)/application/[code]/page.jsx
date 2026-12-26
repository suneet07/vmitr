import Link from 'next/link';
import { notFound } from 'next/navigation';
import { withdraw } from '../../actions/join';
import CopyButton from '@/components/app/CopyButton';
import Door from '@/components/app/Door';
import Form from '@/components/app/Form';
import Pay from '@/components/app/Pay';
import { connected, sql } from '@/lib/app/db';
import { money } from '@/lib/app/format';
import { testPay } from '@/lib/app/money';
import { siteUrl } from '@/lib/app/people';
import { online } from '@/lib/app/razorpay';

export const metadata = { title: 'Your application', referrer: 'no-referrer' };

/* The applicant's own page. The code in the address is their key, so no sign-in is needed. */
export default async function Application({ params, searchParams }) {
  const { code } = await params;
  const [row] = connected ? await sql`select a.*, c.name as chapter from applications a join chapters c on c.id = a.chapter_id where a.track_code = ${code}` : [];
  if (!row) notFound();
  const [payment] = await sql`select * from payments where application_id = ${row.id} and status <> 'cancelled' order by created_at desc limit 1`;
  const at = { new: 0, recommended: 1, approved: 2, joined: 4 }[row.status];
  const steps = ['Application sent', 'Looked at by the chapter', 'Approved by Vmitr', ...(payment || row.status !== 'joined' ? ['Payment'] : []), 'Member'];
  return (
    <Door title={`Your application to ${row.chapter}`}>
      {(await searchParams).new && <p className="right" role="status" style={{ marginTop: 14 }}>Thank you, {row.name}. Keep the link to this page: it shows how your application is going.</p>}
      {at === undefined ? <p style={{ marginTop: 16 }}>{row.status === 'declined' ? 'The chapter could not offer you a place this time. Thank you for your interest.' : 'You withdrew this application.'}</p> : (
        <ol className="track">{steps.map((label, index) => <li key={label} data-state={index < at || row.status === 'joined' || !index ? 'done' : index === at ? 'now' : undefined}>{label}</li>)}</ol>
      )}
      {row.status === 'approved' && payment?.status === 'due' && <><p className="big" style={{ margin: '10px 0' }}>{money(payment.total)}</p><p className="quiet" style={{ marginBottom: 14 }}>{payment.label}{payment.gst > 0 && `, including ${Number(payment.gst_percent)}% GST`}</p><Pay id={payment.id} code={code} amount={money(payment.total)} online={online} test={testPay} /></>}
      {row.status === 'approved' && payment?.status === 'paid' && <p>We received your payment. Vmitr is opening your account and will contact you.</p>}
      {row.status === 'joined' && <p>Welcome to Vmitr. Your sign-in link comes by email or WhatsApp. <Link className="text-link" href="/sign-in">Sign in</Link></p>}
      <div className="buttons" style={{ marginTop: 22 }}>
        {payment?.status === 'paid' && <a className="btn plain" href={`/invoice/${payment.id}?code=${code}`}>See the invoice</a>}
        <CopyButton text={`${siteUrl()}/application/${code}`} label="Copy this page’s link" />
      </div>
      {['new', 'recommended', 'approved'].includes(row.status) && payment?.status !== 'paid' && <details style={{ marginTop: 18 }}><summary className="text-link">Withdraw my application</summary><Form action={withdraw} submit="Yes, withdraw it" tone="danger"><input type="hidden" name="code" value={code} /></Form></details>}
    </Door>
  );
}
