'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Briefcase, Buildings, CalendarDots, ChartBar, ClockCounterClockwise, Coffee, Handshake, House, Tag, UserPlus, UsersThree } from '@phosphor-icons/react';

const own = [['/dashboard', 'Home', House], ['/dashboard/referrals', 'Referrals', Handshake], ['/dashboard/business', 'Business', Briefcase], ['/dashboard/one-to-ones', 'One-to-ones', Coffee], ['/dashboard/meetings', 'Meetings', CalendarDots], ['/dashboard/members', 'Members', UsersThree], ['/dashboard/visitors', 'Visitors', UserPlus]];
const chapterLinks = base => [[base, 'Overview', House], [`${base}/meetings`, 'Meetings', CalendarDots], [`${base}/visitors`, 'Visitors', UserPlus], [`${base}/members`, 'Members', UsersThree], [`${base}/reports`, 'Reports', ChartBar]];
const admin = [['/dashboard/admin', 'Overview', House], ['/dashboard/admin/members', 'Members', UsersThree], ['/dashboard/admin/chapters', 'Chapters', Buildings], ['/dashboard/admin/categories', 'Categories', Tag], ['/dashboard/admin/activity', 'Activity', ClockCounterClockwise]];

/* The three areas (own, chapter, admin) and the pages inside the open one. Pages check access themselves. */
export default function Bar({ chapter, leads, isAdmin, name, face, signOut }) {
  const path = usePathname();
  const menu = useRef(null);
  const nav = useRef(null);
  useEffect(() => {
    menu.current?.removeAttribute('open');
    nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [path]);

  const open = path.match(/^\/dashboard\/chapter\/([^/]+)/)?.[1] ?? chapter;
  const area = path.startsWith('/dashboard/chapter/') ? 'chapter' : path.startsWith('/dashboard/admin') ? 'admin' : 'own';
  const links = area === 'chapter' ? chapterLinks(`/dashboard/chapter/${open}`) : area === 'admin' ? admin : chapter ? own : [];
  const areas = [chapter && ['own', '/dashboard', 'Mine'], (leads || area === 'chapter') && open && ['chapter', `/dashboard/chapter/${open}`, 'Chapter'], isAdmin && ['admin', '/dashboard/admin', 'Admin']].filter(Boolean);
  const here = (href, index) => (index ? path.startsWith(href) : path === href);

  return (
    <header className="bar">
      <Link className="brand" href="/dashboard"><img src="/img/logo.png" alt="Vmitr" width="85" height="46" /></Link>
      <nav ref={nav} aria-label="Pages">{links.map(([href, label, Icon], index) => <Link key={href} href={href} aria-current={here(href, index) ? 'page' : undefined}><Icon size={22} />{label}</Link>)}</nav>
      <div className="you">
        {areas.length > 1 && <div className="areas" role="navigation" aria-label="Area">{areas.map(([key, href, label]) => <Link key={key} href={href} aria-current={key === area ? 'true' : undefined}>{label}</Link>)}</div>}
        <details className="menu" ref={menu}>
          <summary aria-label="Your account">{face}</summary>
          <div>
            <p>{name}</p>
            <Link href="/dashboard/profile">My profile</Link>
            <a href="/">Vmitr website</a>
            <form action={signOut}><button>Sign out</button></form>
          </div>
        </details>
      </div>
    </header>
  );
}
