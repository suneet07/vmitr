import { EnvelopeSimple, MapPin, Phone } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import { address, agency, email, mapLink, phone } from '@/lib/site';
import Go from './Go';

const columns = [
  { title: 'Explore', links: [['Home', '/'], ['About us', '/about'], ['Services', '/#services'], ['Meetups', '/about#meetups'], ['Our team', '/about#team']] },
  { title: 'Membership', links: [['How to join', '/#join'], ['Subscriptions', '/subscriptions'], ['Arambh', '/arambh'], ['Shubarambh', '/shubarambh'], ['Member Login', '/login']] },
];

export default function Footer() {
  return (
    <footer>
      <div className="foot-cols">
        <div className="foot-brand">
          <Go href="/"><Image src="/img/logo.png" alt="Vmitr home" width={304} height={164} unoptimized /></Go>
          <p>Referral marketing and professional networking in Delhi. Build connections that grow your business.</p>
        </div>
        {columns.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2>{title}</h2>
            {links.map(([label, href]) => <Go key={label} href={href}>{label}</Go>)}
          </nav>
        ))}
        <address>
          <h2>Contact</h2>
          <Go href={phone.href}><Phone className="icon" />{phone.label}</Go>
          <Go href={`mailto:${email}`}><EnvelopeSimple className="icon" />{email}</Go>
          <Go href={mapLink}><MapPin className="icon" />{address}</Go>
        </address>
      </div>
      <div className="foot-base">
        <p>©2026 Vmitr. All rights reserved. <span className="credit">Managed by <Go href={agency.href}>{agency.name}</Go></span></p>
        <p>Vmitr is part of Vyappar Network International Pvt Ltd.</p>
      </div>
    </footer>
  );
}
