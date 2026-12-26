import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Card, Face, PageHead, Reach } from '@/components/app/Bits';
import { requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, phoneText } from '@/lib/app/format';
import { isId } from '@/lib/app/forms';

export const metadata = { title: 'Member' };

export default async function Member({ params }) {
  const me = await requireMember();
  const { id } = await params;
  const [person] = isId(id) ? await sql`
    select m.id, m.name, m.company, m.phone, m.email, m.photo_id, m.logo_id, m.city, m.about, m.keywords, m.ideal_referral, m.weekly_ask, m.weekly_ask_on, m.website, m.gstin, m.joined_on, m.chapter_id, k.name as category, c.name as chapter
    from members m left join chapters c on c.id = m.chapter_id left join categories k on k.id = m.category_id where m.id = ${id} and m.status = 'active'` : [];
  if (!person) notFound();
  const same = person.chapter_id && person.chapter_id === me.chapter_id && person.id !== me.id;
  const facts = [['Ideal referral', person.ideal_referral], ['About the business', person.about], ['Good to know them for', person.keywords]].filter(([, value]) => value);
  return (
    <>
      <PageHead title={person.name}>
        {same && <><Link className="btn plain" href={`/dashboard/add/one-to-one?with=${person.id}`}>Record a one-to-one</Link><Link className="btn" href={`/dashboard/add/referral?to=${person.id}`}>Give a referral</Link></>}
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
              {person.gstin && <div><dt>GSTIN</dt><dd>{person.gstin}</dd></div>}
              <div><dt>Member since</dt><dd>{day(person.joined_on)}</dd></div>
            </dl>
          </div>
        </Card>
        <div className="stack w8">
          {person.weekly_ask && <Card title="This week’s ask"><p className="ask">{person.weekly_ask}</p><small>Updated {day(person.weekly_ask_on)}</small></Card>}
          <Card>{facts.length ? <dl className="facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <p className="quiet">{person.name} has not described their business yet.</p>}</Card>
          {person.logo_id && <Card>
            <img src={`/api/image/${person.logo_id}`} alt={`${person.company || person.name} logo`} style={{ maxWidth: 240, maxHeight: 140 }} />
          </Card>}
        </div>
      </div>
    </>
  );
}
