import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';

/* Fades in whatever has just been chosen. Mark those elements with data-swap. */
export function useSwap(scope, choice) {
  const last = useRef(choice);
  useGSAP(() => {
    if (last.current === choice) return;
    last.current = choice;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.from('[data-swap]', { autoAlpha: 0, y: 20, duration: .5, ease: 'power3.out', stagger: .07, clearProps: 'all' });
  }, { scope, dependencies: [choice], revertOnUpdate: true });
}
