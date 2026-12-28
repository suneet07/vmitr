import Link from 'next/link';
import { cancelPayment, recordPayment } from '../../../actions/pay';
import { Card, Empty, Field, PageHead, Tabs, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { load } from '@/lib/app/api';
import { day, money, paymentMethods, today } from '@/lib/app/format';

export const metadata = { title: 'Payments' };

export default async function Payments({ searchParams }) {
  const query = await searchParams;
  const paid = query.show === 'paid';
  const { rows, sum, range, online, test } = await load('/admin/payments', query);
  const base = '/dashboard/admin/payments';
  return (
    <>
      <PageHead title="Payments"><Link className="btn plain" href="/dashboard/admin/fees">Fees and GST</Link>{paid && <a className="btn" href={`${base}/download?from=${range.from}&to=${range.to}`}>Download for Excel</a>}</PageHead>
      <p className="quiet" style={{ marginBottom: 16 }}>{online ? 'Online payment through Razorpay is on.' : test ? 'Online payment is in test mode: people can finish a payment without any money moving.' : 'Online payment is off until Razorpay is connected. Record payments here as they arrive.'}</p>
      <Tabs items={[{ href: base, label: 'Waiting', on: !paid }, { href: `${base}?show=paid`, label: 'Received', on: paid }]} />
      <Card>
        {paid && <form className="filters" style={{ marginBottom: 20 }}><input type="hidden" name="show" value="paid" /><Field label="From"><input type="date" name="from" defaultValue={range.from} /></Field><Field label="To"><input type="date" name="to" defaultValue={range.to} /></Field><button className="btn plain">Show</button><p>Received <strong>{money(sum.total)}</strong>, of which GST {money(sum.gst)}. Test payments are not counted.</p></form>}
        {rows.length ? <ul className="list">{rows.map(row => (
          <li key={row.id}>
            <div className="who"><h3>{row.who}</h3><p>{[row.label, row.chapter, paid && day(row.paid_on), paid && paymentMethods[row.method], row.reference, row.invoice_no].filter(Boolean).join(' · ')}</p></div>
            {row.method === 'test' && <Tag kind="waiting">Test</Tag>}<span>{money(row.total)}</span>
            {paid ? <a className="btn plain small" href={`/invoice/${row.id}`}>Invoice</a> : (
              <details><summary className="text-link">Record it as paid</summary>
                <Form action={recordPayment} submit="It is paid" quiet><input type="hidden" name="id" value={row.id} />
                  <Field label="How?"><select name="method" required>{Object.entries(paymentMethods).slice(0, 4).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
                  <Field label="When?"><input type="date" name="paid_on" required max={today()} defaultValue={today()} /></Field>
                  <Field label="Reference" wide><input name="reference" maxLength={100} placeholder="UPI or cheque number" /></Field>
                </Form>
                {row.kind !== 'joining' && <Form action={cancelPayment} submit="Cancel this payment" tone="danger small" className="buttons" quiet><input type="hidden" name="id" value={row.id} /></Form>}
              </details>
            )}
          </li>
        ))}</ul> : <Empty>{paid ? 'No payments in these dates.' : 'No one owes a payment.'}</Empty>}
      </Card>
    </>
  );
}
