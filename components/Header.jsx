'use client';

import { Briefcase, CalendarDots, Crown, EnvelopeSimple, Handshake, House, SignIn, Star, UsersThree } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { whatsapp } from '@/lib/site';
import Go from './Go';

/* `phone` marks links that only the phone menu shows; the icons are only shown there too */
const links = [
  { label: 'Home', href: '/', icon: House, phone: true },
  { label: 'About', href: '/about', icon: UsersThree },
  { label: 'Services', href: '/#services', icon: Briefcase },
  { label: 'Meetups', href: '/about#meetups', home: '/#meetups', icon: CalendarDots },
  { label: 'Subscriptions', href: '/subscriptions', also: ['/arambh', '/shubarambh'], icon: Crown },
  { label: 'Contact', href: '/contact', icon: EnvelopeSimple },
];
const membership = [
  { label: 'Arambh', href: '/arambh', icon: Handshake },
  { label: 'Shubarambh', href: '/shubarambh', icon: Star },
];

export default function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false); /* true until the menu has slid out, so the header stays put meanwhile */
  const [solid, setSolid] = useState(false);
  const close = () => setOpen(false);
  const current = (href, also = []) => (href === path ? 'page' : also.includes(path) ? 'true' : undefined);

  /* Turns white once the hero has passed under it */
  useEffect(() => {
    const hero = document.querySelector('.hero');
    if (!hero) return;
    const watch = new IntersectionObserver(([entry]) => setSolid(!entry.isIntersecting), { rootMargin: '-90px 0px 0px' });
    watch.observe(hero);
    return () => watch.disconnect();
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const key = event => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);

  return (
    <>
      <header className={`top${solid ? ' solid' : ''}${menu ? ' menu' : ''}`}>
        <Go className="logo" href="/" onClick={close}><Image src="/img/logo.png" alt="Vmitr, Dosti Aur Vyapaar" width={304} height={164} priority unoptimized /></Go>
        <button className="burger" type="button" aria-expanded={open} aria-controls="menu" aria-label="Menu" onClick={() => { setMenu(true); setOpen(!open); }}><i /><i /></button>
        <nav id="menu" className={open ? 'open' : undefined} aria-label="Main" data-lenis-prevent onTransitionEnd={event => event.target === event.currentTarget && !open && setMenu(false)}>
          <div className="links">
            {links.map(({ label, href, home, also, icon: Icon, phone }) => (
              <Go key={label} className={phone && 'phone-only'} href={path === '/' && home ? home : href} aria-current={current(href, also)} onClick={close}><Icon className="icon" />{label}</Go>
            ))}
          </div>
          <div className="member">
            <p className="phone-only">Membership</p>
            {membership.map(({ label, href, icon: Icon }) => (
              <Go key={label} className="phone-only" href={href} aria-current={current(href)} onClick={close}><Icon className="icon" />{label}</Go>
            ))}
            <Go className="login" href="/login" aria-current={current('/login')} onClick={close}><SignIn className="icon" />Member Login</Go>
          </div>
          <Go className="btn white" href={whatsapp()} onClick={close}>Join Vmitr</Go>
        </nav>
      </header>
      {/* Dims the page behind the open phone menu; a tap on it closes the menu */}
      <div className={open ? 'veil open' : 'veil'} onClick={close} />
    </>
  );
}
