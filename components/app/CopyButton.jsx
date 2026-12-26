'use client';

import { useState } from 'react';

export default function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return <button type="button" className="btn plain" onClick={copy}>{copied ? 'Copied' : label}</button>;
}
