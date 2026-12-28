'use client';

import { useState } from 'react';

/* A button that asks once more: the first press only turns it into the real one, with the words in `yes` */
export default function Sure({ yes, children, disabled, className, ...button }) {
  const [sure, setSure] = useState(false);
  if (!sure) return <button key="ask" type="button" className={className} disabled={disabled} onClick={() => setSure(true)}>{children}</button>;
  return (
    <>
      <button key="yes" className={`${className} danger`} disabled={disabled} autoFocus {...button}>{yes}</button>
      <button key="no" type="button" className={className} onClick={() => setSure(false)}>Keep it</button>
    </>
  );
}
