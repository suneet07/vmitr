'use client';

import { PageHead } from '@/components/app/Bits';

export default function Failed({ reset }) {
  return <><PageHead title="This page did not load" /><p>Please try again. If it keeps happening, tell Vmitr.</p><p style={{ marginTop: 16 }}><button className="btn" onClick={reset}>Try again</button></p></>;
}
