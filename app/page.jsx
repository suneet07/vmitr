import { Handshake, Phone } from '@phosphor-icons/react/dist/ssr';
import Button from '@/components/Button';
import Checks from '@/components/Checks';
import Figures from '@/components/Figures';
import Join from '@/components/Join';
import Light from '@/components/Light';
import MeetupRail from '@/components/MeetupRail';
import Photo from '@/components/Photo';
import Pills from '@/components/Pills';
import SectionHead from '@/components/SectionHead';
import ServiceCards from '@/components/ServiceCards';
// import Services from '@/components/Services'; // earlier services section, see below
import StreetMap from '@/components/StreetMap';
import Team from '@/components/Team';
import Voices from '@/components/Voices';
import WhatsAppForm from '@/components/WhatsAppForm';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { benefits, figures } from '@/data/home';
import { arambh, shubarambh } from '@/data/plans';
import { phone } from '@/lib/site';

const plans = [
  { ...arambh, tone: 'mint', button: 'line' },
  { ...shubarambh, tone: 'full', button: 'white' },
];

export default function Home() {
  return (
    <main id="home">
      <section className="hero" aria-label="Welcome">
        <Light />
        <h1>Build connections that grow your business</h1>
        <WhatsAppForm className="ask">
          <label htmlFor="hero-name">Interested in joining Vmitr?</label>
          <p>Tell us your name and we will carry on in WhatsApp.</p>
          <div>
            <input id="hero-name" name="name" type="text" autoComplete="name" placeholder="Your name" required />
            <Button tone="white">Join Vmitr</Button>
          </div>
        </WhatsAppForm>
        <div className="cluster">
          <div className="main-photo"><Photo name="award" alt="Two Vmitr members with an award plaque" sizes="(max-width: 999px) 100vw, 560px" priority /></div>
          <div className="glass delegates">
            <strong>100+</strong><span>business delegates</span>
            <div className="dots" aria-hidden="true">{Array.from({ length: 100 }, (_, i) => <i key={i} />)}</div>
          </div>
          <div className="card motto"><span className="disc"><Handshake className="icon" /></span><b>Dosti Aur<br />Vyapaar</b></div>
        </div>
      </section>

      <Figures title="Expand your network to infinity with Vmitr" figures={figures.map(({ value, label }) => ({ value, label }))} />

      {/* Services. To go back to the earlier section (the turning list with one large photo),
          remove <ServiceCards />, then uncomment <Services /> here and its import at the top. */}
      <ServiceCards />
      {/* <Services /> */}

      <section className="about" id="about">
        <p className="statement wrap">Where your meetups convert into businesses and friendship drives growth.</p>
        <div className="chapter"><Photo name="chapter" alt="Members of the Vmitr Aarambh chapter, North West Delhi" sizes="100vw" /></div>
        <div className="belief wrap">
          <p>Vmitr is a referral marketing company. We believe in the power of collaboration to drive success.</p>
          <Pills items={benefits} />
        </div>
      </section>

      <MeetupRail />

      <Join />

      <Voices />

      <section className="plans wrap" id="subscriptions">
        <SectionHead title="Two ways to begin">
          <p>Choose the plan that fits your business goals. Whether you&apos;re starting out or scaling up, we&apos;ve got you covered.</p>
        </SectionHead>
        <div className="pair">
          {plans.map(({ name, href, short, highlights, tone, button }) => (
            <article key={name} className={`plan ${tone}`}>
              <h3>{name}</h3>
              <p>{short}</p>
              <Checks items={highlights} />
              <Button tone={button} icon={null} href={href}>See {name}</Button>
            </article>
          ))}
        </div>
      </section>

      <Team><Button tone="plain" href="/about">About Vmitr</Button></Team>

      <section className="contact" id="contact">
        <SectionHead wrap title="Let's make an impact together"><Button tone="plain" icon={Phone} href={phone.href}>Call {phone.label}</Button></SectionHead>
        <div className="contact-panel">
          <StreetMap />
          <p>Our network brings together entrepreneurs, professionals and industry leaders.</p>
          <WhatsAppForm className="card">
            <label>Your name<input name="name" type="text" autoComplete="name" required /></label>
            <label>Your business<input name="business" type="text" autoComplete="organization" /></label>
            <label>Message<textarea data-lenis-prevent name="message" rows={3} /></label>
            <Button icon={WhatsAppIcon}>Join Vmitr</Button>
            <small>This opens WhatsApp with your details filled in. Nothing is sent until you press send there.</small>
          </WhatsAppForm>
        </div>
      </section>
    </main>
  );
}
