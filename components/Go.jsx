'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { scrollToTarget } from '@/lib/scroll';

/* One link for everything: pages, sections, and outside addresses.
   A link to a section of the page you are on glides there. */
export default function Go({ href, onClick, ...rest }) {
  const path = usePathname();

  if (!href.startsWith('/')) {
    const outside = href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {};
    return <a href={href} onClick={onClick} {...outside} {...rest} />;
  }

  const [page, hash] = href.split('#');
  const click = event => {
    onClick?.(event);
    if (page !== path || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const target = hash ? document.getElementById(hash) : 0;
    if (target === null) return;
    event.preventDefault();
    window.history.pushState(null, '', href);
    scrollToTarget(target);
  };
  return <Link href={href} onClick={click} {...rest} />;
}
