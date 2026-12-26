import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { excel } from '@/lib/app/excel';
import { isDate } from '@/lib/app/forms';
import { day, paymentMethods } from '@/lib/app/format';

/* For the accountant: every received payment with its tax */
export async function GET(request) {
  await requireAdmin();
  const [from, to] = ['from', 'to'].map(key => request.nextUrl.searchParams.get(key));
  if (!isDate(from) || !isDate(to)) return new Response(null, { status: 404 });
  const rows = await sql`select * from payments where status = 'paid' and paid_on between ${from} and ${to} order by paid_on, invoice_no`;
  const tax = (row, name) => row.invoice.tax.find(([key]) => key === name)?.[2] ?? 0;
  return excel(`payments-${from}-to-${to}`, [['Invoice', 'text'], ['Date', 'text'], ['Name', 'text'], ['Business', 'text'], ['GSTIN', 'text'], ['For', 'text'], ['Paid by', 'text'], ['Reference', 'text'], ['Before GST', 'number'], ['CGST', 'number'], ['SGST', 'number'], ['IGST', 'number'], ['Total', 'number']],
    rows.map(row => [row.invoice_no, day(row.paid_on), row.invoice.buyer.name, row.invoice.buyer.company, row.invoice.buyer.gstin, row.label, paymentMethods[row.method], row.reference, row.amount, tax(row, 'CGST'), tax(row, 'SGST'), tax(row, 'IGST'), row.total]));
}
