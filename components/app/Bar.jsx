'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Briefcase, Buildings, CalendarDots, ChartBar, Coffee, DotsThreeCircle, Handshake, House, Receipt, UserPlus, UsersThree } from '@phosphor-icons/react';

const own = [['/dashboard', 'Home', House], ['/dashboard/referrals', 'Referrals', Handshake], ['/dashboard/business', 'Business', Briefcase], ['/dashboard/one-to-ones', 'One-to-ones', Coffee], ['/dashboard/meetings', 'Meetings', CalendarDots], ['/dashboard/members', 'Members', UsersThree], ['/dashboard/visitors', 'Visitors', UserPlus], ['/dashboard/more', 'More', DotsThreeCircle]];
const chapterLinks = base => [[base, 'Overview', House], [`${base}/meetings`, 'Meetings', CalendarDots], [`${base}/visitors`, 'Visitors', UserPlus], [`${base}/members`, 'Members', UsersThree], [`${base}/reports`, 'Reports', ChartBar], [`${base}/more`, 'More', DotsThreeCircle]];
const admin = [['/dashboard/admin', 'Overview', House], ['/dashboard/admin/members', 'Members', UsersThree], ['/dashboard/admin/chapters', 'Chapters', Buildings], ['/dashboard/admin/applications', 'Applications', UserPlus], ['/dashboard/admin/payments', 'Payments', Receipt], ['/dashboard/admin/more', 'More', DotsThreeCircle]];

/* The three areas (own, chapter, admin) and the pages inside the open one. Pages check access themselves. */
export default function Bar({ unread, chapter, leads, isAdmin, name, face, signOut }) {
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
  /* Pages without their own link belong under More */
  const under = href => path === href || path.startsWith(`${href}/`);
  const known = links.slice(1).some(([href]) => under(href));
  const here = (href, index) => (index ? under(href) || (href.endsWith('/more') && !known && path !== links[0][0] && !path.startsWith('/dashboard/add') && path !== '/dashboard/profile') : path === href);

  return (
    <header className="bar">
      <Link className="brand" href="/dashboard"><img src="/img/logo.png" alt="Vmitr" width="85" height="46" /></Link>
      <nav ref={nav} aria-label="Pages">{links.map(([href, label, Icon], index) => <Link key={href} href={href} aria-current={here(href, index) ? 'page' : undefined}><Icon size={22} />{label}</Link>)}</nav>
      <div className="you">
        {areas.length > 1 && <div className="areas" role="navigation" aria-label="Area">{areas.map(([key, href, label]) => <Link key={key} href={href} aria-current={key === area ? 'true' : undefined}>{label}</Link>)}</div>}
        <details className="menu" ref={menu}>
          <summary aria-label={unread ? 'Your account, with new messages' : 'Your account'}>{face}{unread > 0 && <i className="dot" />}</summary>
          <div>
            <p>{name}</p>
            <Link href="/dashboard/profile">My profile</Link>
            <Link href="/dashboard/messages">Messages</Link>
            <a href="/">Vmitr website</a>
            <form action={signOut}><button>Sign out</button></form>
          </div>
        </details>
      </div>
    </header>
  );
}
