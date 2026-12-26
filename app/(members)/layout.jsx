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

export default function MembersLayout({ children }) {
  return <html lang="en" className={geist.variable}><body>{children}<Pwa /></body></html>;
}
