'use client';

import { useState } from 'react';
import { voices } from '@/data/people';
import Arrows from './Arrows';
import Photo from './Photo';
import Quote from './Quote';
import SectionHead from './SectionHead';

const quotes = voices.filter(voice => voice.short);

export default function Voices() {
  const [on, setOn] = useState(0);
  const move = way => setOn((on + way + quotes.length) % quotes.length);

  return (
    <section className="voices wrap" id="voices">
      <SectionHead title="What members say"><Arrows what="member" onPrevious={() => move(-1)} onNext={() => move(1)} /></SectionHead>
      <div className="voice-grid">
        <div className="quote" aria-live="polite">
          {quotes.map(({ name, role, short }, i) => <Quote key={name} name={name} role={role} text={short} className={i === on ? 'on' : undefined} />)}
        </div>
        <div className="voice-photo"><Photo name="table" alt="Members at a long table during a chapter meeting" /></div>
        <div className="fact line"><strong><span data-count="3">3</span> months</strong><p>to more high-quality leads than the whole previous year, for Mamta Sharma</p></div>
        <div className="fact fill"><strong><span data-count="80">80</span>%</strong><p>of Sandeep Singh&apos;s new clients now come through referrals</p></div>
      </div>
    </section>
  );
}
