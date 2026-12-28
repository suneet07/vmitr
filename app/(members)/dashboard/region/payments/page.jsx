import Link from 'next/link';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import Table from '@/components/app/Table';
import { load } from '@/lib/app/api';
import { money, number } from '@/lib/app/format';

export const metadata = { title: 'Payments' };

/* Totals of each chapter. The payments themselves are on the chapter's own money page. */
export default async function RegionPayments({ searchParams }) {
  const { range, rows } = await load('/oversight/payments', await searchParams);
  const sum = key => money(rows.reduce((total, row) => total + Number(row[key]), 0));
  return (
    <>
      <PageHead title="Payments" />
      <Card>
        <form className="filters" style={{ marginBottom: 20 }}><Field label="From"><input type="date" name="from" defaultValue={range.from} /></Field><Field label="To"><input type="date" name="to" defaultValue={range.to} /></Field><button className="btn plain">Show</button><p>Received <strong>{sum('received')}</strong>, still owed <strong>{sum('owed')}</strong></p></form>
        {rows.length ? <Table><thead><tr><th>Chapter</th><th className="num">Received</th><th className="num">Owed</th><th className="num">Open payments</th><th className="num">Renewals in 60 days</th><th className="num">Late renewals</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.slug}><td><Link href={`/dashboard/chapter/${row.slug}/money`}>{row.name}</Link></td><td className="num">{money(row.received)}</td><td className="num">{money(row.owed)}</td><td className="num">{number(row.open)}</td><td className="num">{number(row.soon)}</td><td className="num">{number(row.late)}</td></tr>)}</tbody></Table> : <Empty>No chapters are with you yet.</Empty>}
      </Card>
    </>
  );
}
