'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Briefcase, Buildings, CalendarDots, CaretDown, CaretUpDown, BookOpen, ChartBar, Coffee, DotsThreeCircle, Handshake, Heartbeat, House, IdentificationBadge, Receipt, UserPlus, UsersThree } from '@phosphor-icons/react';
import { Install } from '../Pwa';
import { morePages } from '@/lib/app/pages';
import { closedToAdvisers } from '@/shared/roles';

const pages = {
  own: [['', 'Home', House], ['/referrals', 'Referrals', Handshake], ['/business', 'Business', Briefcase], ['/one-to-ones', 'One-to-ones', Coffee], ['/meetings', 'Meetings', CalendarDots], ['/members', 'Members', UsersThree], ['/visitors', 'Visitors', UserPlus]],
  chapter: [['', 'Overview', House], ['/meetings', 'Meetings', CalendarDots], ['/visitors', 'Visitors', UserPlus], ['/members', 'Members', UsersThree], ['/reports', 'Reports', ChartBar, 'meetings']],
  region: [['', 'Overview', House], ['/health', 'Health', Heartbeat], ['/teams', 'Teams', IdentificationBadge], ['/applications', 'Applications', UserPlus], ['/payments', 'Payments', Receipt], ['/library', 'Library', BookOpen]],
  admin: [['', 'Overview', House], ['/members', 'Members', UsersThree], ['/chapters', 'Chapters', Buildings], ['/applications', 'Applications', UserPlus], ['/payments', 'Payments', Receipt]],
};

/* The left side panel: the areas (own, chapter, region, admin), then the pages of the open one.
   `cares` are the chapters a regional manager or adviser looks after.
   On a phone the same pages sit along the bottom of the screen. Pages check access themselves. */
export default function Side({ unread, chapter, jobs, cares, isAdmin, name, face, signOut }) {
  const path = usePathname();
  const menu = useRef(null);
  const nav = useRef(null);
  useEffect(() => {
    menu.current?.removeAttribute('open');
    nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [path]);

  const open = [path.match(/^\/dashboard\/chapter\/([^/]+)/)?.[1]].find(slug => slug && (isAdmin || (slug === chapter && jobs.length > 0) || cares.some(item => item.slug === slug))) ?? chapter ?? cares[0]?.slug;
  const manages = cares.some(item => item.manages);
  const care = cares.find(item => item.slug === open);
  const can = job => isAdmin || care?.manages || (open === chapter && (jobs.includes('head') || jobs.includes(job))) || (care && !closedToAdvisers.includes(job));

  /* Someone who follows a link to an area that is not theirs keeps their own menu */
  const home = chapter ? 'own' : isAdmin ? 'admin' : 'region';
  const asked = path.match(/^\/dashboard\/(chapter|region|admin)(?=\/|$)/)?.[1];
  const theirs = { chapter: Boolean(open) && (isAdmin || jobs.length > 0 || cares.length > 0), region: cares.length > 0, admin: isAdmin };
  const area = theirs[asked] ? asked : home;
  const base = { own: '/dashboard', chapter: `/dashboard/chapter/${open}`, region: '/dashboard/region', admin: '/dashboard/admin' }[area];
  const areas = [chapter && ['own', '/dashboard', 'Mine'], (jobs.length > 0 || cares.length > 0 || area === 'chapter') && open && ['chapter', `/dashboard/chapter/${open}`, 'Chapter'], cares.length > 0 && ['region', '/dashboard/region', manages ? 'Region' : 'Advising'], isAdmin && ['admin', '/dashboard/admin', 'Admin']].filter(Boolean);
  const links = pages[area].filter(([to, , , job]) => (area !== 'region' || manages || !['/applications', '/payments'].includes(to)) && (!job || can(job)));
  const more = (morePages[area] ?? []).filter(([, , , job]) => !job || can(job));

  const under = to => path === base + to || (to && path.startsWith(`${base}${to}/`));
  const inMore = under('/more') || more.some(([to]) => under(to));
  /* A phone has room for five pages; the member's other two are on the More page there */
  const extra = more.length > 0 ? links.slice(5) : [];
  const link = ([to, label, Icon]) => <Link key={to} className={extra.some(item => item[0] === to) ? 'off-phone' : undefined} href={base + to} aria-current={under(to) ? 'page' : undefined}>{Icon && <Icon size={19} />}{label}</Link>;

  return (
    <header className="side">
      <Link className="brand" href="/dashboard"><img src="/img/logo.png" alt="Vmitr" width="85" height="46" /></Link>
      {areas.length > 1 && <div className="areas" role="navigation" aria-label="Area">{areas.map(([key, href, label]) => <Link key={key} href={href} aria-current={key === area ? 'true' : undefined}>{label}</Link>)}</div>}
      <nav ref={nav} aria-label="Pages">
        {links.map(link)}
        {more.length > 0 && <>
          <Link className="on-phone" href={`${base}/more`} aria-current={inMore || extra.some(([to]) => under(to)) ? 'page' : undefined}><DotsThreeCircle size={19} />More</Link>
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
