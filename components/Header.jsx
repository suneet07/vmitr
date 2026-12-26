'use client';

import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { whatsapp } from '@/lib/site';
import Go from './Go';

const links = [
  { label: 'About', href: '/about' },
  { label: 'Services', href: '/#services' },
  { label: 'Meetups', href: '/about#meetups', home: '/#meetups' },
  { label: 'Subscriptions', href: '/subscriptions', also: ['/arambh', '/shubarambh'] },
  { label: 'Contact', href: '/contact' },
];

export default function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const close = () => setOpen(false);
  const current = (href, also = []) => (href === path || also.includes(path) ? 'page' : undefined);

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
      <header className={solid ? 'top solid' : 'top'}>
        <Go className="logo" href="/" onClick={close}><Image src="/img/logo.png" alt="Vmitr, Dosti Aur Vyapaar" width={304} height={164} priority unoptimized /></Go>
        <button className="burger" type="button" aria-expanded={open} aria-controls="menu" aria-label="Menu" onClick={() => setOpen(!open)}><i /><i /></button>
        <nav id="menu" className={open ? 'open' : undefined} aria-label="Main">
          <div className="links">
            {links.map(({ label, href, home, also }) => (
              <Go key={label} href={path === '/' && home ? home : href} aria-current={current(href, also)} onClick={close}>{label}</Go>
            ))}
          </div>
          <Go className="login" href="/login" aria-current={current('/login')} onClick={close}>Member Login</Go>
          <Go className="btn white" href={whatsapp()} onClick={close}>Join Vmitr</Go>
        </nav>
      </header>
      {/* Dims the page behind the open phone menu; a tap on it closes the menu */}
      <div className={open ? 'veil open' : 'veil'} onClick={close} />
    </>
  );
}
