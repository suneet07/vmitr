import localFont from 'next/font/local';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import Pwa from '@/components/Pwa';
import './globals.css';

const geist = localFont({ src: '../fonts/geist-latin.woff2', weight: '100 900', display: 'swap', variable: '--font-geist' });

export const metadata = {
  title: { default: 'Vmitr | Dosti Aur Vyapaar', template: '%s | Vmitr' },
  description: 'Vmitr is a referral marketing and business networking company in Delhi. Build connections that grow your business.',
  openGraph: { siteName: 'Vmitr', type: 'website', locale: 'en_IN' },
  icons: { icon: '/img/logo.png', apple: '/app/icon-full-192.png' },
  appleWebApp: { title: 'Vmitr' },
};

export const viewport = { themeColor: '#ffffff' };

/* "opening" hides the first screen until its entrance is ready; the page motion removes it */
export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geist.variable} opening`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <a className="skip" href="#home">Skip to content</a>
        <Header />
        {children}
        <Footer />
        <Pwa />
      </body>
    </html>
  );
}
