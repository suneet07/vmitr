import localFont from 'next/font/local';
import './members.css';

const geist = localFont({ src: '../fonts/geist-latin.woff2', weight: '100 900', display: 'swap', variable: '--font-geist' });

export const metadata = {
  title: { default: 'Vmitr members', template: '%s | Vmitr members' },
  icons: { icon: '/img/logo.png' },
  robots: { index: false },
};

export const viewport = { themeColor: '#f1f2f1' };

export default function MembersLayout({ children }) {
  return <html lang="en" className={geist.variable}><body>{children}</body></html>;
}
