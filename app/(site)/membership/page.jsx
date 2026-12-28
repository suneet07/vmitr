import { Check } from '@phosphor-icons/react/dist/ssr';
import Button from '@/components/Button';
import Checks from '@/components/Checks';
import Closing from '@/components/Closing';
import Light from '@/components/Light';
import Pills from '@/components/Pills';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { benefits } from '@/data/home';
import { arambh, shubarambh } from '@/data/plans';
import { whatsapp } from '@/lib/site';

export const metadata = {
  title: 'Membership',
  description: 'Vmitr membership has two chapters: Arambh to start in referral marketing, Shubarambh to scale up.',
};

const offers = [
  { ...arambh, tag: 'Starter', tone: 'pale', button: 'green' },
  { ...shubarambh, tag: 'Recommended', tone: 'deep', button: 'white' },
];

const Included = () => <td><Check className="icon" /><span className="hidden">Included</span></td>;

export default function Membership() {
  return (
    <main id="home">
      <section className="hero sub plans-hero" aria-label="Membership">
        <Light low />
        <h1>Our membership</h1>
        <p className="intro">Choose the chapter that fits your business goals. Whether you&apos;re starting out or scaling up, we&apos;ve got you covered.</p>
      </section>

      <section className="offers wrap" aria-label="Chapters">
        {offers.map(({ name, href, tag, tone, button, summary, highlights }) => (
          <article key={name} className={`offer ${tone}`}>
            <div className="offer-top"><h2>{name}</h2><span>{tag}</span></div>
            <p>{summary}</p>
            <Checks items={highlights} />
            <Button tone={button} href={href}>See {name}</Button>
          </article>
        ))}
      </section>

      <section className="compare wrap">
        <h2>Compare what is included</h2>
        <table>
          <thead><tr><th scope="col"><span className="hidden">Feature</span></th><th scope="col">Arambh</th><th scope="col">Shubarambh</th></tr></thead>
          <tbody>{arambh.features.map(feature => <tr key={feature}><th scope="row">{feature}</th><Included /><Included /></tr>)}</tbody>
          <tbody>{shubarambh.features.map(feature => <tr key={feature}><th scope="row">{feature}</th><td><span className="hidden">Not included</span></td><Included /></tr>)}</tbody>
        </table>
      </section>

      <section className="belief wrap solo">
        <p>Vmitr is a referral marketing company that transforms ideas into masterpieces.</p>
        <Pills items={benefits.slice(0, 7)} />
      </section>

      <Closing title="Not sure which chapter fits you?" text="Talk to us on WhatsApp and we will help you choose.">
        <Button tone="white" icon={WhatsAppIcon} href={whatsapp()}>Connect on WhatsApp</Button>
      </Closing>
    </main>
  );
}
