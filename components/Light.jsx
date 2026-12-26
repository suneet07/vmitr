'use client';

import { useLayoutEffect, useRef } from 'react';
import { startLight } from '@/lib/light';

/* ribs: fluted glass. turn: lit from above. low: on phones the bright edge stays under the text. */
export default function Light({ ribs = false, turn = false, low = false }) {
  const canvas = useRef(null);
  useLayoutEffect(() => startLight(canvas.current, { ribs, turn, low }), [ribs, turn, low]);
  return <canvas className="light" ref={canvas} aria-hidden="true" />;
}
