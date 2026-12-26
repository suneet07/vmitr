'use client';

import { useEffect, useRef, useState } from 'react';
import { meetups } from '@/data/home';
import { sizeOf } from '@/data/photos';
import Arrows from './Arrows';
import Photo from './Photo';
import SectionHead from './SectionHead';

const widthOf = name => { const [w, h] = sizeOf(name); return `calc(${(w / h).toFixed(3)} * clamp(230px, 30vw, 430px))`; };

/* Swipe through the photos, or use the arrows */
export default function MeetupRail() {
  const rail = useRef(null);
  const bar = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = rail.current;
    const line = bar.current;
    const update = () => {
      const room = el.scrollWidth - el.clientWidth;
      const part = el.clientWidth / el.scrollWidth;
      const at = room > 0 ? Math.min(1, Math.max(0, el.scrollLeft / room)) : 1;
      line.style.transform = `scaleX(${part + (1 - part) * at})`;
      const start = at < .01, end = at > .99;
      setEdge(was => (was.start === start && was.end === end ? was : { start, end }));
    };
    const size = new ResizeObserver(update);
    size.observe(el);
    el.addEventListener('scroll', update, { passive: true });
    return () => { size.disconnect(); el.removeEventListener('scroll', update); };
  }, []);

  const move = way => {
    const [first, second] = rail.current.children;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.current.scrollBy({ left: way * (second.offsetLeft - first.offsetLeft), behavior: calm ? 'auto' : 'smooth' });
  };

  return (
    <section className="meetups" id="meetups">
      <SectionHead wrap title="Our offline meetups">
        <Arrows what="photo" atStart={edge.start} atEnd={edge.end} onPrevious={() => move(-1)} onNext={() => move(1)} />
      </SectionHead>
      <ul className="rail" ref={rail} tabIndex={0} aria-label="Meetup photos">
        {meetups.map(([name, alt]) => <li key={name}><Photo name={name} alt={alt} sizes={widthOf(name)} /></li>)}
      </ul>
      <div className="progress wrap" aria-hidden="true"><i><b ref={bar} /></i></div>
    </section>
  );
}
