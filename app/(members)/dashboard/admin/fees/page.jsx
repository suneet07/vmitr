import { removeFee, saveFee, saveSeller } from '../../../actions/rules';
import { Card, Empty, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, plural, rupees, today } from '@/lib/app/format';
import { settings } from '@/lib/app/settings';

export const metadata = { title: 'Fees and GST' };

const kinds = { joining: 'Joining', renewal: 'Renewal', late: 'Late renewal, added on top' };

export default async function Fees() {
  await requireAdmin();
  const [rules, chapters, fees] = await Promise.all([settings(), sql`select id, name from chapters order by name`, sql`select f.*, c.name as chapter from fees f left join chapters c on c.id = f.chapter_id order by f.kind, c.name nulls first, f.years, f.starts_on desc`]);
  return (
    <>
      <PageHead title="Fees and GST" />
      <div className="grid">
        <Card className="w7" title="Prices">
          {fees.length ? <ul className="list">{fees.map(row => <li key={row.id}><div className="who"><h3>{kinds[row.kind]}{row.kind !== 'late' && `, ${plural(row.years, 'year')}`}</h3><p>{row.chapter ?? 'Every chapter without its own price'}, from {day(row.starts_on)}</p></div><strong>{rupees(row.amount)}</strong><Form action={removeFee} className="buttons" submit="Remove" tone="plain small" quiet><input type="hidden" name="id" value={row.id} /></Form></li>)}</ul> : <Empty>No prices are set. Until then approved applicants join without paying, and members cannot renew online.</Empty>}
        </Card>
        <Card className="w5" title="Set a price">
          <Form action={saveFee} submit="Save the price" clear>
            <Field label="For"><select name="kind">{Object.entries(kinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
            <Field label="Chapter"><select name="chapter"><option value="">Every chapter</option>{chapters.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
            <Field label="Length"><select name="years">{[1, 2, 3].map(years => <option key={years} value={years}>{plural(years, 'year')}</option>)}</select></Field>
            <Field label="Rupees, before GST"><input name="amount" required inputMode="numeric" /></Field>
            <Field label="From" hint="The newest price that has started is used." wide><input type="date" name="starts_on" required defaultValue={today()} /></Field>
          </Form>
        </Card>
        <Card title="Invoices">
          <Form action={saveSeller} submit="Save">
            <Field label="Name on invoices"><input name="legal_name" required maxLength={200} defaultValue={rules.legal_name} /></Field>
            <Field label="GSTIN" hint="Leave empty if Vmitr is not registered. Receipts are then made without GST."><input name="gstin" maxLength={15} autoCapitalize="characters" defaultValue={rules.gstin} /></Field>
            <Field label="Address" wide><textarea name="address" maxLength={500} defaultValue={rules.address} /></Field>
            <Field label="GST rate, %" hint="Your accountant can tell you the rate and the SAC code."><input name="gst_percent" inputMode="decimal" defaultValue={rules.gst_percent ?? ''} /></Field>
            <Field label="SAC code"><input name="sac" maxLength={10} defaultValue={rules.sac} /></Field>
            <Field label="Invoice numbers start with"><input name="invoice_prefix" required maxLength={4} defaultValue={rules.invoice_prefix} /></Field>
            <Field label="Days after the renewal date before a late fee"><input name="late_days" type="number" min={0} max={90} required defaultValue={rules.late_days} /></Field>
          </Form>
        </Card>
      </div>
    </>
  );
}
