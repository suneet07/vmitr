import { EnvelopeSimple, MapPin, Phone } from '@phosphor-icons/react/dist/ssr';
import Button from '@/components/Button';
import Go from '@/components/Go';
import Light from '@/components/Light';
import PhoneInput from '@/components/PhoneInput';
import StreetMap from '@/components/StreetMap';
import WhatsAppForm from '@/components/WhatsAppForm';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { address, email, mapLink, phone } from '@/lib/site';

export const metadata = {
  title: 'Contact',
  description: 'Call, write to or visit Vmitr in Pitampura, New Delhi.',
};

const ways = [
  { icon: Phone, title: 'Call us', text: phone.label, href: phone.href },
  { icon: EnvelopeSimple, title: 'Write to us', text: email, href: `mailto:${email}` },
  { icon: MapPin, title: 'Visit us', text: address, href: mapLink },
];

export default function Contact() {
  return (
    <main id="home">
      <section className="hero sub contact-hero" aria-label="Contact">
        <Light low />
        <div className="plan-copy">
          <h1>Get in touch with us</h1>
          <p className="intro">We believe in the power of collaboration. Reach out and let&apos;s start a conversation about growing your business together.</p>
        </div>
        <WhatsAppForm className="card message">
          <h2>Send a message</h2>
          <label>Your name<input name="name" type="text" autoComplete="name" required /></label>
          <label>Phone number<PhoneInput required /></label>
          <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
          <label>Message<textarea data-lenis-prevent name="message" rows={4} required /></label>
          <div className="send">
            <Button icon={WhatsAppIcon}>Send on WhatsApp</Button>
            <Button tone="plain" icon={null} name="by" value="email">Send by email</Button>
          </div>
          <small>This opens WhatsApp or your email app with your message filled in. We promise not to disclose your personal information to third parties.</small>
        </WhatsAppForm>
      </section>

      <section className="reach wrap" aria-label="Ways to reach us">
        {ways.map(({ icon: Icon, title, text, href }) => (
          <Go key={title} href={href}><span className="disc"><Icon className="icon" /></span><h2>{title}</h2><p>{text}</p></Go>
        ))}
      </section>

      <section className="map" aria-label="Map">
        <StreetMap />
      </section>
    </main>
  );
}
