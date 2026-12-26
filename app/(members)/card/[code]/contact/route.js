import { cardOf } from '@/lib/app/card';
import { connected } from '@/lib/app/db';

const safe = value => value.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/* The card as a file that phones add to their contacts */
export async function GET(request, { params }) {
  const person = connected ? await cardOf((await params).code) : null;
  if (!person) return new Response(null, { status: 404 });
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${safe(person.name)}`, `N:${safe(person.name)};;;;`, person.company && `ORG:${safe(person.company)}`, person.category && `TITLE:${safe(person.category)}`, `TEL;TYPE=CELL:${person.phone}`, `EMAIL:${safe(person.email)}`, person.website && `URL:${person.website}`, 'END:VCARD'];
  return new Response(lines.filter(Boolean).join('\r\n'), { headers: { 'Content-Type': 'text/vcard; charset=utf-8', 'Content-Disposition': 'attachment; filename="contact.vcf"' } });
}
