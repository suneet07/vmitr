import Link from 'next/link';
import { Phone } from '@phosphor-icons/react/dist/ssr';
import { whatsappTo } from '@/lib/app/format';
import WhatsAppIcon from '../WhatsAppIcon';
import { AutoOpen } from './Auto';

export const PageHead = ({ title, children }) => <header className="page-head"><h1>{title}</h1>{children && <div>{children}</div>}</header>;

export const Card = ({ title, action, className = '', children }) => (
  <section className={`card ${className}`}>
    {title && <header><h2>{title}</h2>{action}</header>}
    {children}
  </section>
);

export const Tag = ({ kind = '', children }) => <span className={`tag ${kind}`}>{children}</span>;

export const Empty = ({ children, href, label }) => <div className="empty"><p>{children}</p>{href && <Link className="btn" href={href}>{label}</Link>}</div>;

const initials = name => name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
export const Face = ({ person, large }) => (person.photo_id
  ? <img className={`face${large ? ' large' : ''}`} src={`/api/image/${person.photo_id}`} alt="" />
  : <span className={`face${large ? ' large' : ''}`} aria-hidden="true">{initials(person.name)}</span>);

export const Reach = ({ phone, name, text }) => phone && (
  <span className="reach">
    <a href={`tel:${phone}`} aria-label={`Call ${name}`}><Phone size={18} /></a>
    <a className="whatsapp" href={whatsappTo(phone, text)} target="_blank" rel="noopener" aria-label={`WhatsApp ${name}`}><WhatsAppIcon /></a>
  </span>
);

export const Field = ({ label, hint, wide, children }) => <label className={wide ? 'field wide' : 'field'}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;

/* A long row of tabs becomes a dropdown on a phone */
export const Tabs = ({ items }) => {
  const long = items.length > 6;
  return (
    <>
      {long && <div className="tabs-pick"><AutoOpen label="View" value={items.find(item => item.on)?.href} options={items} /></div>}
      <nav className={long ? 'tabs long' : 'tabs'} aria-label="View">{items.map(({ href, label, on }) => <Link key={href} href={href} aria-current={on ? 'page' : undefined}>{label}</Link>)}</nav>
    </>
  );
};

const news = {
  referral: 'Referral saved.', business: 'Business saved. The amount stays private to you.', 'one-to-one': 'One-to-one saved. You both get credit for it.',
  deleted: 'Entry deleted.', saved: 'Changes saved.', member: 'Member added. Now send them their sign-in link.', chapter: 'Chapter saved.', erased: 'Personal details erased.', deleted_application: 'Application deleted.', sent: 'Your email is on its way. Its result is in the list below.',
};
export const News = ({ done }) => (news[done] ? <p className="right news" role="status">{news[done]}</p> : null);

export const Change = ({ now, before, label }) => {
  if (before === null || before === undefined) return null;
  const gap = now - before;
  return <p className="change"><b>{gap > 0 ? '▲' : gap < 0 ? '▼' : ''} {before ? `${Math.abs(Math.round((gap / before) * 100))}%` : gap ? 'New' : 'Same'}</b> <span>vs {label}</span></p>;
};
