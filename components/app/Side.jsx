'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Briefcase, Buildings, CalendarDots, CaretDown, CaretUpDown, ChartBar, Coffee, DotsThreeCircle, Handshake, House, Receipt, UserPlus, UsersThree } from '@phosphor-icons/react';
import { Install } from '../Pwa';
import { morePages } from '@/lib/app/pages';

const pages = {
  own: [['', 'Home', House], ['/referrals', 'Referrals', Handshake], ['/business', 'Business', Briefcase], ['/one-to-ones', 'One-to-ones', Coffee], ['/meetings', 'Meetings', CalendarDots], ['/members', 'Members', UsersThree], ['/visitors', 'Visitors', UserPlus]],
  chapter: [['', 'Overview', House], ['/meetings', 'Meetings', CalendarDots], ['/visitors', 'Visitors', UserPlus], ['/members', 'Members', UsersThree], ['/reports', 'Reports', ChartBar]],
  admin: [['', 'Overview', House], ['/members', 'Members', UsersThree], ['/chapters', 'Chapters', Buildings], ['/applications', 'Applications', UserPlus], ['/payments', 'Payments', Receipt]],
};

/* The left side panel: the three areas (own, chapter, admin), then the pages of the open one.
   On a phone the same pages sit along the bottom of the screen. Pages check access themselves. */
export default function Side({ unread, chapter, jobs, isAdmin, name, face, signOut }) {
  const path = usePathname();
  const menu = useRef(null);
  const nav = useRef(null);
  useEffect(() => {
    menu.current?.removeAttribute('open');
    nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [path]);

  const open = path.match(/^\/dashboard\/chapter\/([^/]+)/)?.[1] ?? chapter;
  const area = path.startsWith('/dashboard/chapter/') ? 'chapter' : path.startsWith('/dashboard/admin') || (!chapter && isAdmin) ? 'admin' : 'own';
  const base = { own: '/dashboard', chapter: `/dashboard/chapter/${open}`, admin: '/dashboard/admin' }[area];
  const areas = [chapter && ['own', '/dashboard', 'Mine'], (jobs.length > 0 || area === 'chapter') && open && ['chapter', `/dashboard/chapter/${open}`, 'Chapter'], isAdmin && ['admin', '/dashboard/admin', 'Admin']].filter(Boolean);
  const links = area === 'own' && !chapter ? [] : pages[area];
  const more = links.length ? morePages[area].filter(([, , , job]) => !job || isAdmin || jobs.includes('head') || jobs.includes(job)) : [];

  const under = to => path === base + to || (to && path.startsWith(`${base}${to}/`));
  const inMore = under('/more') || more.some(([to]) => under(to));
  const link = ([to, label, Icon]) => <Link key={to} href={base + to} aria-current={under(to) ? 'page' : undefined}>{Icon && <Icon size={19} />}{label}</Link>;

  return (
    <header className="side">
      <Link className="brand" href="/dashboard"><img src="/img/logo.png" alt="Vmitr" width="85" height="46" /></Link>
      {areas.length > 1 && <div className="areas" role="navigation" aria-label="Area">{areas.map(([key, href, label]) => <Link key={key} href={href} aria-current={key === area ? 'true' : undefined}>{label}</Link>)}</div>}
      <nav ref={nav} aria-label="Pages">
        {links.map(link)}
        {more.length > 0 && <>
          <Link className="on-phone" href={`${base}/more`} aria-current={inMore ? 'page' : undefined}><DotsThreeCircle size={19} />More</Link>
          <details key={area} open={inMore}><summary><DotsThreeCircle size={19} />More<CaretDown className="caret" size={13} /></summary>{more.map(([to, label]) => link([to, label]))}</details>
        </>}
      </nav>
      <details className="menu" ref={menu}>
        <summary aria-label={`${name}, your account${unread ? ', with new messages' : ''}`}><span className="who">{face}{unread > 0 && <i className="dot" />}</span><b>{name}</b><CaretUpDown size={15} /></summary>
        <div>
          <p>{name}</p>
          <Link href="/dashboard/profile">My profile</Link>
          <Link href="/dashboard/messages">Messages{unread > 0 && ` (${unread})`}</Link>
          <a href="/">Vmitr website</a>
          <Install />
          <form action={signOut}><button>Sign out</button></form>
        </div>
      </details>
    </header>
  );
}
