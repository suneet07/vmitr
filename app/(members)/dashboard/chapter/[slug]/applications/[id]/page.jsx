import Link from 'next/link';
import { notFound } from 'next/navigation';
import { approve, eraseApplication, review } from '../../../../../actions/join';
import { Card, Field, PageHead, Reach, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { applicationStatus, day, phoneText, plural } from '@/lib/app/format';
import { isId } from '@/lib/app/forms';
import { feeFor, priceText } from '@/lib/app/money';
import { siteUrl } from '@/lib/app/people';

export const metadata = { title: 'Application' };

export default async function OneApplication({ params }) {
  const { slug, id } = await params;
  const { me, chapter } = await requireLeader(slug, 'joining');
  const [row] = isId(id) ? await sql`
    select a.*, (a.created_at at time zone 'Asia/Kolkata')::date as on, k.name as category, m.name as host, p.status as payment
    from applications a left join categories k on k.id = a.category_id left join members m on m.id = a.referred_by left join payments p on p.application_id = a.id and p.status <> 'cancelled'
    where a.id = ${id} and a.chapter_id = ${chapter.id}` : [];
  if (!row) notFound();
  const [visits, categories, fee] = await Promise.all([
    sql`select w.held_on, v.status from visitors v join meetings w on w.id = v.meeting_id where v.chapter_id = ${chapter.id} and v.phone = ${row.phone} order by w.held_on`,
    sql`select k.id, k.name, (select name from members where chapter_id = ${chapter.id} and category_id = k.id and status <> 'left' and not category_exception limit 1) as holder from categories k where k.active or k.id = ${row.category_id} order by k.name`,
    feeFor(chapter.id, 'joining', row.years),
  ]);
  const holder = categories.find(item => item.id === row.category_id)?.holder;
  const came = visits.filter(visit => ['attended', 'joined'].includes(visit.status));
  const hidden = <><input type="hidden" name="id" value={id} /><input type="hidden" name="chapter" value={slug} /></>;
  const waiting = ['new', 'recommended'].includes(row.status);
  const facts = [['Type of business', row.category], ['What they do', row.about], ['Experience', row.experience], ['Phone', phoneText(row.phone)], ['Email', row.email], ['GSTIN', row.gstin], ['Membership', plural(row.years, 'year')], ['Invited by', row.host], ['Visited', came.length ? came.map(visit => day(visit.held_on)).join(', ') : 'Not yet, with this phone number'], ['Applied', day(row.on)]];
  return (
    <>
      <PageHead title={row.name}><Tag kind={row.status === 'new' ? 'new' : row.status}>{applicationStatus[row.status]}</Tag></PageHead>
      <div className="grid">
        <Card className="w7" title={row.company}>
          <dl className="facts">{facts.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <p style={{ marginTop: 18 }}><Reach phone={row.phone} name={row.name} text={`Hello ${row.name}, thank you for applying to Vmitr ${chapter.name}. You can follow your application here: ${siteUrl()}/application/${row.track_code}`} /></p>
        </Card>
        <div className="stack w5" style={{ alignContent: 'start' }}>
          {waiting && holder && <Card title="Category taken"><p>{holder} already has this category in {chapter.name}.</p></Card>}
          {waiting && <Card title="The chapter’s view"><Form action={review}>{hidden}<Field label="Note" hint="Only leaders and Vmitr can read this." wide><textarea name="note" maxLength={1000} defaultValue={row.note} /></Field><div className="buttons">{row.status === 'new' && <button className="btn" name="step" value="recommended">Recommend</button>}<button className="btn danger" name="step" value="declined">Decline</button></div></Form></Card>}
          {!waiting && row.note && <Card title="The chapter’s note"><p>{row.note}</p></Card>}
          {waiting && me.is_admin && <Card title="Vmitr’s decision"><Form action={approve} submit="Approve">{hidden}
            <Field label="Category" wide><select name="category" required defaultValue={row.category_id ?? ''}>{categories.map(item => <option key={item.id} value={item.id}>{item.name}{item.holder ? ` (${item.holder})` : ''}</option>)}</select></Field>
            <label className="tick wide"><input type="checkbox" name="exception" value="yes" /><span>Allow a second member in this category</span></label>
            <p className="quiet wide">{fee ? `They pay ${await priceText(fee)} next, and become a member when it arrives.` : <>No joining fee is set for {plural(row.years, 'year')}, so they become a member at once. <Link className="text-link" href="/dashboard/admin/fees">Set fees</Link></>}</p></Form></Card>}
          {waiting && !me.is_admin && <p className="quiet">Vmitr makes the final decision after your recommendation.</p>}
          {row.status === 'approved' && <Card title="Next"><p>{row.payment === 'paid' ? 'They have paid, but could not be added by itself. Please see the activity list.' : 'Waiting for their payment.'}</p>{me.is_admin && <p style={{ marginTop: 12 }}><Link className="btn plain" href="/dashboard/admin/payments">Record a payment</Link></p>}{me.is_admin && row.payment !== 'paid' && <Form action={review}>{hidden}<button className="btn danger" name="step" value="declined">Decline after all</button></Form>}</Card>}
          {row.status === 'joined' && me.is_admin && row.member_id && <Card title="Member"><Link className="btn plain" href={`/dashboard/admin/members/${row.member_id}`}>Open the member</Link></Card>}
          {me.is_admin && ['declined', 'withdrawn'].includes(row.status) && <Card title="Delete"><Form action={eraseApplication} submit="Delete this application" tone="danger">{hidden}</Form></Card>}
        </div>
      </div>
    </>
  );
}
