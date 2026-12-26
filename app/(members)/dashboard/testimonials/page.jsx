import Link from 'next/link';
import { askTestimonial, removeTestimonial, showTestimonial, writeTestimonial } from '../../actions/network';
import { Card, Empty, Field, PageHead, Tabs, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { colleagues, personOption } from '@/lib/app/entries';

export const metadata = { title: 'Testimonials' };

export default async function Testimonials({ searchParams }) {
  const me = await requireChapterMember();
  const { view, to } = await searchParams;
  const received = view === 'received';
  const [people, rows, asked] = await Promise.all([
    colleagues(me),
    sql`select t.*, m.name, m.id as other from testimonials t join members m on m.id = ${received ? sql`t.from_id` : sql`t.to_id`} where ${received ? sql`t.to_id` : sql`t.from_id`} = ${me.id} and t.text <> '' order by t.created_at desc`,
    sql`select t.id, m.id as other, m.name from testimonials t join members m on m.id = t.to_id where t.from_id = ${me.id} and t.text = '' and m.status = 'active'`,
  ]);
  const pick = (label, value) => <Field label={label} wide><select name="member" required defaultValue={value ?? ''}><option value="">Choose a member</option>{people.map(personOption)}</select></Field>;
  return (
    <>
      <PageHead title="Testimonials" />
      {asked.length > 0 && <Card title="You were asked for a few words"><ul className="list">{asked.map(row => <li key={row.id}><div className="who"><h3>{row.name}</h3></div><Link className="btn small" href={`/dashboard/testimonials?to=${row.other}`}>Write</Link></li>)}</ul></Card>}
      <div className="grid" style={{ margin: 'var(--gap) 0' }}>
        <Card className="w7" title="Write a testimonial"><Form key={to} action={writeTestimonial} submit="Save" clear>{pick('About', to)}<Field label="How did they help you or your customer?" wide><textarea name="text" required maxLength={2000} /></Field></Form></Card>
        <Card className="w5" title="Ask for one"><Form action={askTestimonial} submit="Ask" tone="plain" clear>{pick('Who has seen your work?')}</Form></Card>
      </div>
      <Tabs items={[{ href: '/dashboard/testimonials', label: 'Written by you', on: !received }, { href: '/dashboard/testimonials?view=received', label: 'About you', on: received }]} />
      <Card>{rows.length ? <ul className="list">{rows.map(row => (
        <li key={row.id}><div className="who"><h3><Link href={`/dashboard/members/${row.other}`}>{row.name}</Link></h3><p style={{ whiteSpace: 'pre-line' }}>{row.text}</p></div>
          {received ? <Form action={showTestimonial} className="buttons" quiet><input type="hidden" name="id" value={row.id} />{!row.shown && <Tag>Hidden</Tag>}<button className="btn plain small" name="shown" value={row.shown ? 'no' : 'yes'}>{row.shown ? 'Hide' : 'Show'}</button></Form>
            : <Form action={removeTestimonial} className="buttons" submit="Remove" tone="plain small" quiet><input type="hidden" name="id" value={row.id} /></Form>}</li>
      ))}</ul> : <Empty>{received ? 'No one has written about you yet. Ask a member who has seen your work.' : 'You have not written one yet.'}</Empty>}</Card>
    </>
  );
}
