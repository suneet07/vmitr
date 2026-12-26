import localFont from 'next/font/local';
import { EnvelopeSimpleOpen } from '@phosphor-icons/react/dist/ssr';
import Button from '@/components/Button';
import Closing from '@/components/Closing';
import Go from '@/components/Go';
import Light from '@/components/Light';
import Photo from '@/components/Photo';
import Quote from '@/components/Quote';
import SectionHead from '@/components/SectionHead';
import Stats from '@/components/Stats';
import Team from '@/components/Team';
import Ways from '@/components/Ways';
import { figures, gallery } from '@/data/about';
import { voices } from '@/data/people';
import { sizeOf } from '@/data/photos';
import { whatsapp } from '@/lib/site';

/* Newsreader, a light serif, for the welcome line only */
const newsreader = localFont({
  src: [{ path: '../../fonts/newsreader-light-normal.woff2', style: 'normal' }, { path: '../../fonts/newsreader-light-italic.woff2', style: 'italic' }],
  weight: '300',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
  variable: '--font-newsreader',
});

export const metadata = {
  title: 'About us',
  description: 'About Vmitr: our referral marketing network, our team and our mission to connect businesses.',
};

const ratio = name => { const [w, h] = sizeOf(name); return w / h; };

export default function About() {
  return (
    <main id="home">
      <section className="hero sub about-hero" aria-label="About Vmitr">
        <Light turn low />
        <h1>Businesses achieving goals</h1>
        <p className={`welcome ${newsreader.variable}`}>
          Welcome to Vmitr, where your <em>meetups</em> convert into <em>businesses</em> and <em>friendship</em> drives <em>growth.</em>
        </p>
        <div className="lead-card card">
          <Photo name="arun" alt="Mr. Arun Dabral" sizes="320px" priority />
          <div><b>Mr. Arun Dabral</b><span>Managing Director</span><Go href="/about#team">Meet the team</Go></div>
        </div>
      </section>

      <section className="who wrap">
        <SectionHead title="Welcome to Vmitr"><Button tone="plain" href="/subscriptions">See subscriptions</Button></SectionHead>
        <div className="who-grid">
          <div className="invite">
            <span className="disc"><EnvelopeSimpleOpen className="icon" /></span>
            <p>Become part of an exclusive network by receiving an invitation to a Vmitr chapter. Connect with dynamic professionals and explore new opportunities for growth and collaboration.</p>
            <Button tone="white" href={whatsapp()}>Join Vmitr</Button>
          </div>
          <div className="who-text">
            <h3>Our parent company</h3>
            <p>Vyappar Network International Pvt Ltd is a private limited company in the business services sector, incorporated on April 22, 2026, with its registered office in North-West Delhi. It provides infrastructure, strategic oversight, compliance and resource allocation for its referral marketing network entities such as Vmitr.</p>
            <h3>Our leadership</h3>
            <p>Director Arun Dabral, a visionary in the industry, also leads Team Money Services, an ISO-certified financial solutions provider with over a decade of experience in loans, insurance, mutual funds and IPO advisory. The focus is on innovation and financial empowerment, helping individuals and businesses achieve their goals with confidence.</p>
          </div>
        </div>
      </section>

      <div className="chapter alone"><Photo name="chapter" alt="Members of the Vmitr Aarambh chapter, North West Delhi" sizes="100vw" /></div>

      <Ways />

      <section className="gallery" id="meetups">
        <SectionHead wrap title="Our offline meetups"><Button tone="plain" href="/#join">How to join</Button></SectionHead>
        <div className="rows">
          {gallery.map((row, i) => (
            <ul key={i}>{row.map(([name, alt]) => <li key={name} style={{ '--r': ratio(name) }}><Photo name={name} alt={alt} /></li>)}</ul>
          ))}
        </div>
        <Stats figures={figures} />
      </section>

      <Team><Button tone="plain" href="/contact">Contact us</Button></Team>

      <section className="all-voices wrap" id="voices">
        <SectionHead title="Hear what our members say"><Button href={whatsapp()}>Join Vmitr</Button></SectionHead>
        <div>{voices.map(({ name, role, text }) => <Quote key={name} name={name} role={role} text={text} />)}</div>
      </section>

      <Closing title="Let's make an impact together" text="Our network brings together entrepreneurs, professionals and industry leaders, fostering meaningful connections that fuel growth.">
        <Button tone="white" href="/contact">Contact us</Button>
      </Closing>
    </main>
  );
}
