'use client';

import { useRef, useState } from 'react';
import { ways } from '@/data/about';
import { useSwap } from '@/lib/useSwap';
import Photo from './Photo';
import SectionHead from './SectionHead';

/* Tabs: click one, or use the arrow keys */
export default function Ways() {
  const [on, setOn] = useState(0);
  const box = useRef(null);
  const tabs = useRef([]);
  useSwap(box, on);

  const key = event => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!way) return;
    const next = (on + way + ways.length) % ways.length;
    setOn(next);
    tabs.current[next].focus();
  };

  return (
    <section className="ways wrap">
      <SectionHead title="How we work with you">
        <div className="tabs" role="tablist" aria-label="How we work with you" onKeyDown={key}>
          {ways.map(({ title }, i) => (
            <button key={title} ref={el => { tabs.current[i] = el; }} type="button" role="tab" id={`way-${i}`} aria-controls={`way-panel-${i}`} aria-selected={i === on} tabIndex={i === on ? 0 : -1} onClick={() => setOn(i)}>{title}</button>
          ))}
        </div>
      </SectionHead>
      <div className="tab-panels" ref={box}>
        {ways.map(({ title, text, photo, alt }, i) => (
          <div key={title} role="tabpanel" id={`way-panel-${i}`} aria-labelledby={`way-${i}`} hidden={i !== on}>
            <div data-swap={i === on ? '' : undefined}><Photo name={photo} alt={alt} /></div>
            <div className="tab-text" data-swap={i === on ? '' : undefined}><h3>{title}</h3><p>{text}</p></div>
          </div>
        ))}
      </div>
    </section>
  );
}
