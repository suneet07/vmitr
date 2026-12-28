import Link from 'next/link';
import { approve, eraseApplication, review } from '../../../../../actions/join';
import { Card, Field, PageHead, Reach, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { siteUrl } from '@/lib/app/address';
import { at, load } from '@/lib/app/api';
import { accessTo } from '@/lib/app/auth';
import { applicationStatus, day, phoneText, plural } from '@/lib/app/format';

export const metadata = { title: 'Application' };

export default async function OneApplication({ params }) {
  const { slug, id } = await params;
  const [access, { chapter, application: row, visits, categories, price }] = await Promise.all([accessTo(slug), load(at`/chapters/${slug}/applications/${id}`)]);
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
          <p style={{ marginTop: 18 }}><Reach phone={row.phone} name={row.name} text={`Hello ${row.name}, thank you for applying to Vmitr ${chapter.name}. You can follow your application here: ${siteUrl}/application/${row.track_code}`} /></p>
        </Card>
        <div className="stack w5" style={{ alignContent: 'start' }}>
          {waiting && holder && <Card title="Category taken"><p>{holder} already has this category in {chapter.name}.</p></Card>}
          {waiting && <Card title="The chapter’s view"><Form action={review}>{hidden}<Field label="Note" hint="Only leaders and Vmitr can read this." wide><textarea name="note" maxLength={1000} defaultValue={row.note} /></Field><div className="buttons">{row.status === 'new' && <button className="btn" name="step" value="recommended">Recommend</button>}<button className="btn danger" name="step" value="declined">Decline</button></div></Form></Card>}
          {!waiting && row.note && <Card title="The chapter’s note"><p>{row.note}</p></Card>}
          {waiting && access.above && <Card title="Vmitr’s decision"><Form action={approve} submit="Approve">{hidden}
            <Field label="Category" wide><select name="category" required defaultValue={row.category_id ?? ''}>{categories.map(item => <option key={item.id} value={item.id}>{item.name}{item.holder ? ` (${item.holder})` : ''}</option>)}</select></Field>
            <label className="tick wide"><input type="checkbox" name="exception" value="yes" /><span>Allow a second member in this category</span></label>
            <p className="quiet wide">{price ? `They pay ${price} next, and become a member when it arrives.` : <>No joining fee is set for {plural(row.years, 'year')}, so they become a member at once. {access.role === 'admin' && <Link className="text-link" href="/dashboard/admin/fees">Set fees</Link>}</>}</p></Form></Card>}
          {waiting && !access.above && <p className="quiet">Vmitr makes the final decision after your recommendation.</p>}
          {row.status === 'approved' && <Card title="Next"><p>{row.payment === 'paid' ? 'They have paid, but could not be added by itself. Please see the activity list.' : 'Waiting for their payment.'}</p>{access.jobs.includes('money') && <p style={{ marginTop: 12 }}><Link className="btn plain" href={`/dashboard/chapter/${slug}/money`}>Record a payment</Link></p>}{access.above && row.payment !== 'paid' && <Form action={review}>{hidden}<button className="btn danger" name="step" value="declined">Decline after all</button></Form>}</Card>}
          {row.status === 'joined' && access.role === 'admin' && row.member_id && <Card title="Member"><Link className="btn plain" href={`/dashboard/admin/members/${row.member_id}`}>Open the member</Link></Card>}
          {access.role === 'admin' && ['declined', 'withdrawn'].includes(row.status) && <Card title="Delete"><Form action={eraseApplication} submit="Delete this application" tone="danger">{hidden}</Form></Card>}
        </div>
      </div>
    </>
  );
}
