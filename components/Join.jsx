'use client';

import { useLayoutEffect, useRef } from 'react';
import { joining } from '@/data/home';
import { drawThread } from '@/lib/thread';
import Photo from './Photo';

/* Three steps on one amber line. lib/motion.js sends a dot along it as you scroll. */
export default function Join() {
  const box = useRef(null);

  useLayoutEffect(() => {
    const draw = () => drawThread(box.current);
    draw();
    const watch = new ResizeObserver(draw);
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  return (
    <section className="join" id="join">
      <div className="wrap">
        <h2>How to become a member</h2>
        <div className="path" ref={box}>
          <svg className="thread" aria-hidden="true"><path /><circle cx="0" cy="0" r="13" /></svg>
          <ol>
            {joining.map(({ photo, alt, title, text }) => (
              <li key={title}>
                <div className="spot"><Photo name={photo} alt={alt} sizes="(max-width: 640px) 92vw, (max-width: 999px) 55vw, (max-width: 1500px) 30vw, 430px" /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
