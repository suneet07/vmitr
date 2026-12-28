import { addMoney, recordHere, removeMoney, renewHere } from '../../../../actions/care';
import { Card, Empty, Field, PageHead, Reach, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { Methods, PaidForm } from '@/components/app/PaidForm';
import Table from '@/components/app/Table';
import { at, load } from '@/lib/app/api';
import { day, money, paymentMethods, plural, rupees, today } from '@/lib/app/format';

export const metadata = { title: 'Chapter money' };

/* The treasurer's page: this chapter's payments, renewals and money book */
export default async function ChapterMoney({ params, searchParams }) {
  const { slug } = await params;
  const { range, due, received, total, renewals, book, balance, years } = await load(at`/chapters/${slug}/money`, await searchParams);
  const base = `/dashboard/chapter/${slug}/money`;
  const hidden = <input type="hidden" name="chapter" value={slug} />;
  const owed = due.reduce((sum, row) => sum + Number(row.total), 0);
  const coming = renewals.filter(row => row.renews_on && row.days <= 60);
  const figures = [['Waiting', money(owed), plural(due.length, 'payment')], ['Received', money(total), `${day(range.from)} to ${day(range.to)}`], ['Renewals in 60 days', coming.filter(row => row.days >= 0).length, `${coming.filter(row => row.days < 0).length} late`], ['In the money book', rupees(balance), 'Balance now']];
  return (
    <>
      <PageHead title="Money" />
      <div className="figures">{figures.map(([label, value, note]) => <section className="card figure" key={label}><h2>{label}</h2><p className="big">{value}</p><p className="change">{note}</p></section>)}</div>
      <Card title="Waiting for payment">{due.length ? <ul className="list">{due.map(row => (
        <li key={row.id}><div className="who"><h3>{row.who}</h3><p>{row.label}</p></div><span>{money(row.total)}</span><Reach phone={row.phone} name={row.who} text={`Hello ${row.who}, a reminder from Vmitr: ${row.label}, ${money(row.total)}, is still open.`} />
          <details><summary className="text-link">Record it as paid</summary><PaidForm action={recordHere}>{hidden}<input type="hidden" name="id" value={row.id} /></PaidForm></details></li>
      ))}</ul> : <Empty>No one owes a payment.</Empty>}</Card>
      <Card title="Renewal dates">{coming.length ? <ul className="list">{coming.map(row => <li key={row.id}><div className="who"><h3>{row.name}</h3><p>{day(row.renews_on)}</p></div><Tag kind={row.days < 0 ? 'late' : ''}>{row.days < 0 ? `Late by ${plural(-row.days, 'day')}` : `In ${plural(row.days, 'day')}`}</Tag><Reach phone={row.phone} name={row.name} text={`Hello ${row.name}, your Vmitr membership runs until ${day(row.renews_on)}. You can renew under Membership in your dashboard.`} /></li>)}</ul> : <Empty>No renewals in the next 60 days.</Empty>}
        {years.length > 0 ? <details style={{ marginTop: 14 }}><summary className="text-link">Record a renewal paid in cash, by UPI, bank or cheque</summary>
          <Form action={renewHere} submit="Record the renewal" clear>{hidden}
            <Field label="Member"><select name="member" required><option value="">Choose</option>{renewals.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
            <Field label="For" hint="The price is the one Vmitr set."><select name="years">{years.map(value => <option key={value} value={value}>{plural(value, 'year')}</option>)}</select></Field>
            <Methods />
            <Field label="Reference"><input name="reference" maxLength={100} placeholder="UPI or cheque number" /></Field>
          </Form></details> : <p className="quiet" style={{ marginTop: 14 }}>Vmitr has not set a renewal price yet.</p>}
      </Card>
      <Card title="Received" action={<a href={`${base}/download?from=${range.from}&to=${range.to}`}>Download for Excel</a>}>
        <form className="filters" style={{ marginBottom: 20 }}><Field label="From"><input type="date" name="from" defaultValue={range.from} /></Field><Field label="To"><input type="date" name="to" defaultValue={range.to} /></Field><button className="btn plain">Show</button></form>
        {received.length ? <ul className="list">{received.map(row => <li key={row.id}><div className="who"><h3>{row.who}</h3><p>{[row.label, day(row.paid_on), paymentMethods[row.method], row.reference, row.invoice_no].filter(Boolean).join(' · ')}</p></div>{row.method === 'test' && <Tag kind="waiting">Test</Tag>}<span>{money(row.total)}</span><a className="btn plain small" href={`/invoice/${row.id}`}>Invoice</a></li>)}</ul> : <Empty>No payments in these dates.</Empty>}
      </Card>
      <Card title="Money book" action={book.length > 0 && <a href={`${base}/download?what=book`}>Download for Excel</a>}>
        <p className="quiet" style={{ marginBottom: 14 }}>The chapter’s own cash: what members put in for the hall or tea, and what was spent. Membership payments go to Vmitr and are not part of it.</p>
        {book.length > 0 && <Table><thead><tr><th>Date</th><th>For</th><th className="num">In</th><th className="num">Out</th><th className="num">Balance</th><th /></tr></thead><tbody>{book.map(row => (
          <tr key={row.id}><td>{day(row.happened_on)}</td><td>{row.what}<br /><small>{row.by}</small></td><td className="num">{row.direction === 'in' ? rupees(row.amount) : ''}</td><td className="num">{row.direction === 'out' ? rupees(row.amount) : ''}</td><td className="num">{rupees(row.balance)}</td><td><Form action={removeMoney} className="buttons" submit="Remove" confirm="Yes, remove" tone="plain small" quiet>{hidden}<input type="hidden" name="id" value={row.id} /></Form></td></tr>
        ))}</tbody></Table>}
        <Form action={addMoney} submit="Add to the book" clear>{hidden}
          <Field label="In or out"><select name="direction"><option value="in">Money in</option><option value="out">Money out</option></select></Field>
          <Field label="Rupees"><input name="amount" required inputMode="numeric" /></Field>
          <Field label="For"><input name="what" required maxLength={200} placeholder="For example: hall rent" /></Field>
          <Field label="Date"><input type="date" name="happened_on" required max={today()} defaultValue={today()} /></Field>
        </Form>
      </Card>
    </>
  );
}
