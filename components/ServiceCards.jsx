'use client';

import { useState } from 'react';
import { Handshake, Lightbulb, Users } from '@phosphor-icons/react';
import { serviceCards } from '@/data/home';
import Photo from './Photo';

const looks = [
  { tone: 'mint', icon: Handshake },
  { tone: 'amber', icon: Users },
  { tone: 'green', icon: Lightbulb },
];

/* Three cards, one open at a time: point at a card, press it or tab to it to open it.
   On phones they are all open and swipe sideways.
   The earlier version of this section, the turning list, is kept in components/Services.jsx. */
export default function ServiceCards() {
  const [open, setOpen] = useState(0);
  return (
    <section className="service-cards wrap" id="services">
      <h2>We generate opportunities and business</h2>
      <div className="panels">
        {serviceCards.map(({ photo, alt, title, text }, i) => {
          const { tone, icon: Icon } = looks[i];
          return (
            <article
              key={title}
              className={`panel ${tone}${open === i ? ' open' : ''}`}
              onPointerEnter={event => event.pointerType === 'mouse' && setOpen(i)}
              onClick={() => setOpen(i)}
              onFocus={() => setOpen(i)}
            >
              <Photo name={photo} alt={alt} sizes="(max-width: 640px) 84vw, (max-width: 1500px) 48vw, 690px" />
              <Icon className="icon" aria-hidden="true" />
              <h3><button type="button" aria-expanded={open === i}>{title}</button></h3>
              <div className="more"><p>{text}</p></div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
