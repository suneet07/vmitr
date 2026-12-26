import { notFound } from 'next/navigation';
import PrintButton from '@/components/app/PrintButton';
import { currentMember } from '@/lib/app/auth';
import { connected } from '@/lib/app/db';
import { day, money, paymentMethods } from '@/lib/app/format';
import { isId } from '@/lib/app/forms';
import { paymentFor } from '@/lib/app/money';

export const metadata = { title: 'Invoice' };

/* One page that prints well, or saves as a PDF from the print window. The numbers were fixed when the payment arrived. */
export default async function Invoice({ params, searchParams }) {
  const { id } = await params;
  const payment = connected && isId(id) ? await paymentFor(id, await currentMember(), (await searchParams).code) : null;
  if (payment?.status !== 'paid') notFound();
  const { seller, buyer, tax } = payment.invoice;
  const party = (title, who) => <div><p className="quiet">{title}</p><h2>{who.company || who.name}</h2>{who.company && <p>{who.name}</p>}{who.address && <p style={{ whiteSpace: 'pre-line' }}>{who.address}</p>}{who.email && <p>{who.email}</p>}{who.gstin && <p>GSTIN {who.gstin}</p>}</div>;
  return (
    <main className="paper">
      <div className="card">
        {payment.method === 'test' && <p className="ask">Test payment. No money moved, and this is not a real invoice.</p>}
        <header><img src="/img/logo.png" alt="Vmitr" height="64" width="118" /><h1>{tax.length ? 'Tax invoice' : 'Receipt'}</h1></header>
        <div className="parties">{party('From', seller)}{party('To', buyer)}<dl className="facts"><div><dt>Number</dt><dd>{payment.invoice_no}</dd></div><div><dt>Date</dt><dd>{day(payment.paid_on)}</dd></div><div><dt>Paid by</dt><dd>{[paymentMethods[payment.method], payment.reference].filter(Boolean).join(', ')}</dd></div></dl></div>
        <table>
          <thead><tr><th>For</th>{seller.sac && <th>SAC</th>}<th className="num">Amount</th></tr></thead>
          <tbody>
            <tr><td>{payment.label}</td>{seller.sac && <td>{seller.sac}</td>}<td className="num">{money(payment.amount)}</td></tr>
            {tax.map(([name, percent, amount]) => <tr key={name}><td colSpan={seller.sac ? 2 : 1}>{name} {percent}%</td><td className="num">{money(amount)}</td></tr>)}
            <tr><td colSpan={seller.sac ? 2 : 1}><strong>Total paid</strong></td><td className="num"><strong>{money(payment.total)}</strong></td></tr>
          </tbody>
        </table>
        <p className="no-print" style={{ marginTop: 24 }}><PrintButton /></p>
      </div>
    </main>
  );
}
