import localFont from 'next/font/local';
import Pwa from '@/components/Pwa';
import './members.css';

const geist = localFont({ src: '../fonts/geist-latin.woff2', weight: '100 900', display: 'swap', variable: '--font-geist' });

export const metadata = {
  title: { default: 'Vmitr members', template: '%s | Vmitr members' },
  icons: { icon: '/img/logo.png', apple: '/app/icon-full-192.png' },
  appleWebApp: { title: 'Vmitr' },
  robots: { index: false },
};

export const viewport = { themeColor: '#ffffff' };

/* Shown on every page of a test copy, so nobody takes its made-up details for real ones. Never on the live site. */
const testCopy = process.env.TEST_COPY === '1' && process.env.VERCEL_ENV !== 'production';

export default function MembersLayout({ children }) {
  return <html lang="en" className={geist.variable}><body>{testCopy && <p className="test-copy">Test copy: the members, meeting details and prices here are made up.</p>}{children}<Pwa /></body></html>;
}
