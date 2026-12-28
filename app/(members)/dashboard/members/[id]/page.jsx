import Link from 'next/link';
import { connect } from '../../../actions/network';
import { Card, Face, PageHead, Reach, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { at, load } from '@/lib/app/api';
import { requireMember } from '@/lib/app/auth';
import { day, phoneText } from '@/lib/app/format';

export const metadata = { title: 'Member' };

export default async function Member({ params }) {
  const { id } = await params;
  const [me, { person, connection: link, testimonials }] = await Promise.all([requireMember(), load(at`/members/${id}`)]);
  const other = person.id !== me.id;
  const near = me.chapter_id && person.chapter_id && other && (person.chapter_id === me.chapter_id || link?.accepted);
  const facts = [['Ideal referral', person.ideal_referral], ['About the business', person.about], ['Good to know them for', person.keywords], ['Introduction before they speak', person.introduction]].filter(([, value]) => value);
  const links = [['Video', person.video], ['LinkedIn', person.linkedin], ['Instagram', person.instagram], ['Facebook', person.facebook]].filter(([, href]) => href);
  return (
    <>
      <PageHead title={person.name}>
        {other && <Link className="btn plain" href={`/dashboard/messages/${person.id}`}>Message</Link>}
        {other && me.chapter_id && person.chapter_id && !near && (link ? <Tag kind="waiting">Connection requested</Tag> : <Form action={connect} className="buttons" submit="Connect" quiet><input type="hidden" name="member" value={person.id} /></Form>)}
        {near && <><Link className="btn plain" href={`/dashboard/add/one-to-one?with=${person.id}`}>Record a one-to-one</Link><Link className="btn" href={`/dashboard/add/referral?to=${person.id}`}>Give a referral</Link></>}
        {person.id === me.id && <Link className="btn" href="/dashboard/profile">Edit my profile</Link>}
      </PageHead>
      <div className="grid">
        <Card className="w4">
          <div className="facts">
            <Face person={person} large />
            <div><h2>{person.company || person.category}</h2><p className="quiet">{[person.company && person.category, person.chapter, person.city].filter(Boolean).join(' · ')}</p></div>
            <Reach phone={person.phone} name={person.name} />
            <dl className="facts">
              {person.phone && <div><dt>Phone</dt><dd>{phoneText(person.phone)}</dd></div>}
              {person.email && <div><dt>Email</dt><dd><a className="text-link" href={`mailto:${person.email}`}>{person.email}</a></dd></div>}
              {person.website && <div><dt>Website</dt><dd><a className="text-link" href={person.website} target="_blank" rel="noopener nofollow">{new URL(person.website).hostname}</a></dd></div>}
              {links.length > 0 && <div><dt>Find them on</dt><dd>{links.map(([label, href], index) => <span key={label}>{index > 0 && ', '}<a className="text-link" href={href} target="_blank" rel="noopener nofollow">{label}</a></span>)}</dd></div>}
              {person.gstin && <div><dt>GSTIN</dt><dd>{person.gstin}</dd></div>}
              <div><dt>Member since</dt><dd>{day(person.joined_on)}</dd></div>
            </dl>
          </div>
        </Card>
        <div className="stack w8">
          {person.weekly_ask && <Card title="This week’s ask"><p className="ask">{person.weekly_ask}</p><small>Updated {day(person.weekly_ask_on)}</small></Card>}
          <Card>{facts.length ? <dl className="facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <p className="quiet">{person.name} has not described their business yet.</p>}</Card>
          {person.gallery.length > 0 && <Card title="Their work"><ul className="gallery">{person.gallery.map(picture => <li key={picture}><img src={`/api/image/${picture}`} alt={`Work by ${person.name}`} loading="lazy" /></li>)}</ul></Card>}
          {testimonials.length > 0 && <Card title="What members say">{<ul className="list">{testimonials.map(row => <li key={row.id}><div className="who"><p className="said">{row.text}</p><small>{[row.name, row.company].filter(Boolean).join(', ')}</small></div></li>)}</ul>}{near && <p style={{ marginTop: 14 }}><Link className="text-link" href={`/dashboard/testimonials?to=${person.id}`}>Write one</Link></p>}</Card>}
          {person.logo_id && <Card>
            <img src={`/api/image/${person.logo_id}`} alt={`${person.company || person.name} logo`} style={{ maxWidth: 240, maxHeight: 140 }} />
          </Card>}
        </div>
      </div>
    </>
  );
}
