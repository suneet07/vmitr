'use client';

import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';

export default function Arrows({ what, onPrevious, onNext, atStart = false, atEnd = false }) {
  return (
    <div className="arrows">
      <button type="button" className="prev" aria-label={`Previous ${what}`} disabled={atStart} onClick={onPrevious}><ArrowLeft className="icon" /></button>
      <button type="button" className="next" aria-label={`Next ${what}`} disabled={atEnd} onClick={onNext}><ArrowRight className="icon" /></button>
    </div>
  );
}
