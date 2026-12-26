import { askRenewal } from '../../actions/pay';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import Pay from '@/components/app/Pay';
import { requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, money, paymentMethods, plural, today } from '@/lib/app/format';
import { priceText, renewalPrice, renewedUntil, testPay } from '@/lib/app/money';
import { online } from '@/lib/app/razorpay';

export const metadata = { title: 'Membership' };

export default async function Membership() {
  const me = await requireChapterMember();
  const [payments, prices] = await Promise.all([
    sql`select * from payments where member_id = ${me.id} and status <> 'cancelled' order by status, created_at desc`,
    Promise.all([1, 2, 3].map(async years => { const price = await renewalPrice(me, years); return price && { years, ...price, text: await priceText(price.amount), until: renewedUntil(me.renews_on, years) }; })).then(list => list.filter(Boolean)),
  ]);
  const due = payments.filter(row => row.status === 'due');
  const paid = payments.filter(row => row.status === 'paid');
  const waiting = due.find(row => row.kind === 'renewal');
  const late = me.renews_on && me.renews_on < today();
  return (
    <>
      <PageHead title="Membership" />
      <div className="grid">
        <Card className="w5" title={me.chapter}>
          <p className="quiet">{me.renews_on ? (late ? 'Renewal was due on' : 'Your membership runs until') : 'Member since'}</p>
          <p className="big">{day(me.renews_on ?? me.joined_on)}</p>
        </Card>
        <Card className="w7" title="Renew">
          {waiting ? (
            <><p className="big">{money(waiting.total)}</p><p className="quiet" style={{ margin: '6px 0 14px' }}>{waiting.label}{waiting.gst > 0 && `, including ${Number(waiting.gst_percent)}% GST`}</p><Pay id={waiting.id} amount={money(waiting.total)} online={online} test={testPay} />
              {prices.length > 1 && <details style={{ marginTop: 16 }}><summary className="text-link">Choose another length</summary><Renew prices={prices} /></details>}</>
          ) : prices.length ? <Renew prices={prices} /> : <Empty>The renewal price is not set yet. Vmitr will tell you what to pay.</Empty>}
        </Card>
        {due.filter(row => row.kind === 'event').map(row => <Card key={row.id} title={row.label}><Pay id={row.id} amount={money(row.total)} online={online} test={testPay} /></Card>)}
        <Card title="Your payments and invoices">
          {paid.length ? <ul className="list">{paid.map(row => <li key={row.id}><div className="who"><h3>{row.label}</h3><p>{[day(row.paid_on), paymentMethods[row.method], row.invoice_no].join(' · ')}</p></div>{row.method === 'test' && <Tag kind="waiting">Test</Tag>}<span>{money(row.total)}</span><a className="btn plain small" href={`/invoice/${row.id}`}>Invoice</a></li>)}</ul> : <Empty>Invoices appear here after your first payment.</Empty>}
        </Card>
      </div>
    </>
  );
}

const Renew = ({ prices }) => (
  <Form action={askRenewal} submit="Continue to payment" quiet>
    <fieldset className="wide"><legend>For how long?</legend><div className="choices">{prices.map((price, index) => <label key={price.years}><input type="radio" name="years" value={price.years} defaultChecked={!index} />{plural(price.years, 'year')}, until {day(price.until)}: {price.text}{price.late > 0 && ', with the late fee'}</label>)}</div></fieldset>
  </Form>
);
