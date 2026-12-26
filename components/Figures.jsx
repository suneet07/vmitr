'use client';

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { numeral } from '@/lib/numerals';
import { setLimit } from '@/lib/scroll';

const most = 257;
const shape = 3 / 4;

/* Seconds: the dots gathering, then the number standing still */
const forming = .85, resting = .35;

/* The same dots every time: a fixed scatter to start from and a fixed mix of green and amber */
const chance = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const amber = Array.from({ length: most }, (_, i) => chance(i) < .2);
const scatter = () => Array.from({ length: most }, (_, i) => ({ x: chance(i + 300) * 2.2 - 1.1, y: (chance(i + 700) * 2.2 - 1.1) * shape, s: .006 }));

function paint(canvas, dots) {
  const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.min(devicePixelRatio || 1, 2);
  if (!w) return;
  if (canvas.width !== Math.round(w * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
  const pen = canvas.getContext('2d');
  pen.setTransform(k * w / 2, 0, 0, k * w / 2, canvas.width / 2, canvas.height / 2);
  pen.clearRect(-2, -2, 4, 4);
  dots.forEach((d, i) => {
    if (d.s < .001) return;
    pen.fillStyle = amber[i] ? '#f6a23c' : '#066e5a';
    pen.beginPath();
    pen.arc(d.x, d.y, d.s, 0, 7);
    pen.fill();
  });
}

/* The section holds while one number after another lights up, and the dots gather into that number.
   With "reduce motion" on, every number is lit and the dots rest in the first. */
export default function Figures({ title, figures }) {
  const box = useRef(null);

  useGSAP(() => {
    gsap.registerPlugin(ScrollTrigger);
    const canvas = box.current.querySelector('canvas');
    const rows = [...box.current.querySelectorAll('dl div')];
    const shapes = figures.map(({ value }) => numeral(value, most, shape));
    let dots = shapes[0];

    const watch = new ResizeObserver(() => paint(canvas, dots));
    watch.observe(canvas);

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const move = gsap.parseEase('power3.inOut');
      const seen = rows.map(() => false);
      let now = -1, wanted = -1, busy = false, flight, count, rest;
      dots = scatter();
      paint(canvas, dots);

      const show = next => {
        now = next;
        busy = !seen[next];
        rows.forEach((row, i) => row.classList.toggle('now', i === next));
        const from = dots.map(d => ({ ...d })), to = shapes[next];
        flight?.kill();
        flight = gsap.to({}, {
          duration: forming,
          ease: 'none',
          onUpdate() {
            const t = this.progress();
            dots.forEach((d, i) => {
              const e = move(gsap.utils.clamp(0, 1, t * 1.45 - chance(i + 50) * .45));
              for (const key of ['x', 'y', 's']) d[key] = from[i][key] + (to[i][key] - from[i][key]) * e;
            });
            paint(canvas, dots);
          },
        });
        /* The figure on the left counts up while the dots gather */
        count?.progress(1);
        const text = rows[next].querySelector('span'), n = { v: 0 };
        count = gsap.to(n, { v: figures[next].value, duration: forming, ease: 'power2.out', onUpdate: () => { text.textContent = Math.round(n.v); } });

        rest?.kill();
        rest = gsap.delayedCall(forming + resting, () => {
          seen[next] = true;
          busy = false;
          follow();
        });
      };

      /* Scrolling asks for a number. The first time through, each one forms and rests before the next. */
      const follow = () => {
        if (busy || wanted === now) return;
        const waiting = seen.findIndex((done, i) => !done && i > now && i <= wanted);
        show(waiting < 0 ? wanted : waiting);
      };
      const ask = next => { wanted = next; follow(); };

      if (window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
        /* Touch: swipes can't be held back smoothly, so all the numbers play in turn once the dots are in view */
        ScrollTrigger.create({ trigger: canvas, start: 'center bottom', onEnter: () => ask(rows.length - 1) });
      } else {
        ScrollTrigger.create({ trigger: box.current, start: 'top 60%', onEnter: () => ask(0) });
        const track = ScrollTrigger.create({
          trigger: box.current,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: ({ progress }) => ask(Math.min(rows.length - 1, Math.floor(progress * rows.length))),
        });

        /* The wheel waits at the end of a number's stretch until that number has been shown */
        setLimit(() => {
          const i = seen.indexOf(false);
          if (i < 0) return null;
          const end = track.start + (track.end - track.start) * (i + 1) / rows.length;
          return window.scrollY <= end + 1 ? end : null;
        });
      }

      return () => {
        flight?.kill();
        count?.kill();
        rest?.kill();
        setLimit(null);
        rows.forEach((row, i) => { row.classList.remove('now'); row.querySelector('span').textContent = figures[i].value; });
        dots = shapes[0];
        paint(canvas, dots);
      };
    });

    return () => watch.disconnect();
  }, { scope: box });

  return (
    <section className="figures" ref={box}>
      <div className="figures-stage wrap">
        <h2>{title}</h2>
        <dl>{figures.map(({ value, label }) => <div key={label}><dt>{label}</dt><dd><span>{value}</span>+</dd></div>)}</dl>
        <canvas aria-hidden="true" />
      </div>
    </section>
  );
}
