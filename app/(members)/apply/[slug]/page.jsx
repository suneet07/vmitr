import Link from 'next/link';
import { notFound } from 'next/navigation';
import { apply } from '../../actions/join';
import { Field } from '@/components/app/Bits';
import Door from '@/components/app/Door';
import Form from '@/components/app/Form';
import { connected, sql } from '@/lib/app/db';
import { plural } from '@/lib/app/format';
import { feeChoices, priceText } from '@/lib/app/money';

export const metadata = { title: 'Apply to join' };

/* Public: anyone with the link can apply */
export default async function Apply({ params, searchParams }) {
  const { slug } = await params;
  const { by } = await searchParams;
  const [chapter] = connected ? await sql`select * from chapters where slug = ${slug} and active` : [];
  if (!chapter) notFound();
  const [categories, fees] = await Promise.all([
    sql`select k.id, k.name, exists (select from members where chapter_id = ${chapter.id} and category_id = k.id and status <> 'left') as taken from categories k where k.active order by k.name`,
    feeChoices(chapter.id, 'joining').then(list => Promise.all(list.map(async fee => ({ ...fee, text: await priceText(fee.amount) })))),
  ]);
  return (
    <Door title={`Join Vmitr ${chapter.name}`}>
      <p className="quiet">The chapter looks at your application first. {fees.length ? 'You pay only after it is approved.' : 'Vmitr will tell you the fee before you pay anything.'}</p>
      <Form action={apply} submit="Send my application">
        <input type="hidden" name="chapter" value={slug} />
        <input type="hidden" name="by" value={typeof by === 'string' ? by : ''} />
        <label className="trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        <Field label="Your name"><input name="name" autoComplete="name" required maxLength={100} /></Field>
        <Field label="Business name"><input name="company" autoComplete="organization" required maxLength={200} /></Field>
        <Field label="Type of business" hint="A chapter has one member for each type of business."><select name="category" required defaultValue=""><option value="">Choose</option>{categories.map(item => <option key={item.id} value={item.id}>{item.name}{item.taken ? ' (taken in this chapter)' : ''}</option>)}</select></Field>
        <Field label="Email address"><input name="email" type="email" autoComplete="email" required /></Field>
        <Field label="Phone number"><input name="phone" type="tel" inputMode="tel" autoComplete="tel" required /></Field>
        <Field label="GSTIN (optional)"><input name="gstin" maxLength={15} autoCapitalize="characters" /></Field>
        <Field label="What does your business do?"><textarea name="about" required maxLength={1500} /></Field>
        <Field label="How long have you been in business? (optional)"><input name="experience" maxLength={1000} /></Field>
        {fees.length > 1 && <fieldset><legend>For how long?</legend><div className="choices">{fees.map((fee, index) => <label key={fee.years}><input type="radio" name="years" value={fee.years} defaultChecked={!index} />{plural(fee.years, 'year')}: {fee.text}</label>)}</div></fieldset>}
        {fees.length === 1 && <p className="ask">Membership for {plural(fees[0].years, 'year')}: {fees[0].text}</p>}
        <label className="tick"><input type="checkbox" name="consent" value="yes" required /><span>I have read the <Link className="text-link" href="/privacy" target="_blank">privacy notice</Link> and agree that Vmitr may use these details for my application.</span></label>
      </Form>
    </Door>
  );
}
