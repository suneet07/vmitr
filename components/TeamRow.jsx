'use client';

import { useEffect, useRef, useState } from 'react';
import { team } from '@/data/people';
import Photo from './Photo';

/* On phones: one person at a time, swiped sideways, with a dot for each. Elsewhere: a plain row, no dots. */
export default function TeamRow() {
  const row = useRef(null);
  const [on, setOn] = useState(0);

  useEffect(() => {
    const people = [...row.current.children];
    const seen = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) setOn(people.indexOf(entry.target));
    }), { root: row.current, rootMargin: '9999px -45%' });
    people.forEach(person => seen.observe(person));
    return () => seen.disconnect();
  }, []);

  const show = i => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const { children } = row.current;
    row.current.scrollTo({ left: children[i].offsetLeft - children[0].offsetLeft, behavior: calm ? 'auto' : 'smooth' });
  };

  return (
    <>
      <ul ref={row}>
        {team.map(({ name, role, photo }) => (
          <li key={name}><Photo name={photo} alt="" sizes="(max-width: 640px) 100vw, (max-width: 999px) 300px, 20vw" /><h3>{name}</h3><p>{role}</p></li>
        ))}
      </ul>
      <div className="team-dots">
        {team.map(({ name }, i) => <button key={name} type="button" aria-label={`Show ${name}`} aria-current={i === on || undefined} onClick={() => show(i)}><i /></button>)}
      </div>
    </>
  );
}
