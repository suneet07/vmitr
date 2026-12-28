'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';

const clock = seconds => `${seconds < 0 ? '+' : ''}${Math.floor(Math.abs(seconds) / 60)}:${String(Math.abs(seconds) % 60).padStart(2, '0')}`;

/* The meeting on a big screen. Arrow keys or space change the slide, S starts and stops the timer, F fills the screen. */
export default function Presenter({ slides, back }) {
  const [at, setAt] = useState(0);
  const [left, setLeft] = useState(slides[0].seconds);
  const [running, setRunning] = useState(false);
  const stage = useRef(null);
  const end = useRef(0);
  const slide = slides[at];

  const go = useCallback(to => {
    const next = Math.min(Math.max(to, 0), slides.length - 1);
    setAt(next);
    setLeft(slides[next].seconds);
    setRunning(false);
  }, [slides]);
  const toggle = useCallback(() => {
    end.current = Date.now() + left * 1000;
    setRunning(now => !now);
  }, [left]);
  const fill = () => (document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen?.().catch(() => {}));

  /* Reads the real time, so the timer stays right when the browser slows down */
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setLeft(Math.round((end.current - Date.now()) / 1000)), 250);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    const press = event => {
      if (event.target.closest?.('a, button') && event.key === ' ') return;
      const act = { ArrowRight: () => go(at + 1), PageDown: () => go(at + 1), ' ': () => go(at + 1), ArrowLeft: () => go(at - 1), PageUp: () => go(at - 1), s: toggle, S: toggle, f: fill, F: fill }[event.key];
      if (act && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        act();
      }
    };
    addEventListener('keydown', press);
    return () => removeEventListener('keydown', press);
  }, [at, go, toggle]);

  return (
    <div className="stage" ref={stage}>
      <header><img src="/img/logo.png" alt="Vmitr" /><span>{slide.part}</span>{slide.seconds > 0 ? <strong className="timer" data-late={left <= 0 || undefined} role="timer">{clock(left)}</strong> : <span />}</header>
      <section aria-live="polite">
        <h1>{slide.title}</h1>
        {slide.text && <p>{slide.text}</p>}
        {slide.photo && <img className="photo" src={slide.photo} alt="" />}
        {slide.numbers && <dl>{slide.numbers.map(([label, value]) => <div key={label}><dd>{value}</dd><dt>{label}</dt></div>)}</dl>}
        {slide.list && <ul>{slide.list.map((item, index) => <li key={index}><b>{item.title}</b>{item.text && <span>{item.text}</span>}</li>)}</ul>}
      </section>
      <footer>
        <Link href={back}>Close</Link>
        <span>{at + 1} of {slides.length}</span>
        <div><button type="button" onClick={fill}>Full screen</button><button type="button" onClick={toggle} disabled={!slide.seconds}>{running ? 'Stop timer' : 'Start timer'}</button><button type="button" onClick={() => go(at - 1)} disabled={!at}>Back</button><button type="button" className="go" onClick={() => go(at + 1)} disabled={at === slides.length - 1}>Next</button></div>
      </footer>
    </div>
  );
}
