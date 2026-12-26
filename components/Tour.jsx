'use client';

import { useRef, useState } from 'react';
import { useSwap } from '@/lib/useSwap';
import Arrows from './Arrows';
import Button from './Button';
import Light from './Light';
import Photo from './Photo';
import SectionHead from './SectionHead';

/* Chapter features: each icon rises as it is chosen */
export default function Tour({ title, items }) {
  const [on, setOn] = useState(0);
  const box = useRef(null);
  useSwap(box, on);
  const move = way => setOn((on + way + items.length) % items.length);
  const swap = i => (i === on ? '' : undefined);

  return (
    <section className="tour">
      <SectionHead wrap title={title}><Button tone="plain" href="/membership">Compare chapters</Button></SectionHead>
      <div className="tour-box" ref={box}>
        <div className="tour-text">
          <div className="tour-copy" aria-live="polite">
            {items.map((item, i) => (
              <div key={item.title} hidden={i !== on}><h3 data-swap={swap(i)}>{item.title}</h3><p data-swap={swap(i)}>{item.text}</p></div>
            ))}
          </div>
          <div className="tour-icons" style={{ '--n': items.length }}>
            {items.map((item, i) => (
              <button key={item.title} type="button" aria-label={item.title} aria-pressed={i === on} onClick={() => setOn(i)}><i>{item.icon}</i></button>
            ))}
          </div>
        </div>
        <div className="tour-view">
          <Light ribs />
          <Arrows what="feature" onPrevious={() => move(-1)} onNext={() => move(1)} />
          <div className="tour-photos">
            {items.map((item, i) => <div key={item.title} hidden={i !== on} data-swap={swap(i)}><Photo name={item.photo} alt={item.alt} sizes="(max-width: 999px) 100vw, 760px" /></div>)}
          </div>
        </div>
      </div>
    </section>
  );
}
