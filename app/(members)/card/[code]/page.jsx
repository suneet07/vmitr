import { notFound } from 'next/navigation';
import { Face } from '@/components/app/Bits';
import Door from '@/components/app/Door';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { cardOf } from '@/lib/app/card';
import { connected } from '@/lib/app/db';
import { phoneText, whatsappTo } from '@/lib/app/format';

export const metadata = { title: 'Contact card' };

/* Public, but only for members who turned their card on */
export default async function ContactCard({ params }) {
  const { code } = await params;
  const person = connected ? await cardOf(code) : null;
  if (!person) notFound();
  return (
    <Door title={person.name}>
      <div className="facts">
        <Face person={person} large />
        <p>{[person.company, person.category, person.city].filter(Boolean).join(' · ')}</p>
        {person.about && <p style={{ whiteSpace: 'pre-line' }}>{person.about}</p>}
        <dl className="facts">
          <div><dt>Phone</dt><dd><a className="text-link" href={`tel:${person.phone}`}>{phoneText(person.phone)}</a></dd></div>
          <div><dt>Email</dt><dd><a className="text-link" href={`mailto:${person.email}`}>{person.email}</a></dd></div>
          {person.website && <div><dt>Website</dt><dd><a className="text-link" href={person.website} rel="noopener nofollow">{new URL(person.website).hostname}</a></dd></div>}
        </dl>
        <div className="buttons"><a className="btn" href={`/card/${code}/contact`}>Save to contacts</a><a className="btn whatsapp" href={whatsappTo(person.phone)}><WhatsAppIcon />WhatsApp</a></div>
        <p className="quiet">Member of Vmitr {person.chapter}. <a className="text-link" href={`/chapters/${person.slug}`}>See the chapter</a></p>
      </div>
    </Door>
  );
}
