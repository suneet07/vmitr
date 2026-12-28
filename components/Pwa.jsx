'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

/* Starts the file that makes Vmitr installable and lets the website open without internet (public/sw.js) */
export default function Pwa() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') navigator.serviceWorker?.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
  }, []);
  return null;
}

const online = change => {
  addEventListener('online', change);
  addEventListener('offline', change);
  return () => { removeEventListener('online', change); removeEventListener('offline', change); };
};

/* Says so when the internet is gone, and holds back every form, so nothing typed is lost */
export function Offline() {
  const off = useSyncExternalStore(online, () => !navigator.onLine, () => false);
  useEffect(() => {
    if (!off) return;
    const hold = event => { event.preventDefault(); event.stopPropagation(); };
    document.addEventListener('submit', hold, true);
    return () => document.removeEventListener('submit', hold, true);
  }, [off]);
  return <p className="offline" role="status">{off && 'No internet. You can save again when you are back online.'}</p>;
}

/* Chrome and Edge hand over their install window once; it is kept until someone presses Install */
let offer = null;
const waiting = new Set();
const tell = () => waiting.forEach(change => change());
if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', event => { offer = event; tell(); });
  addEventListener('appinstalled', () => { offer = null; tell(); });
}
const watch = change => { waiting.add(change); return () => waiting.delete(change); };

/* Shows nothing when Vmitr is already installed, or when the browser cannot install apps */
export function Install({ className }) {
  const ready = useSyncExternalStore(watch, () => Boolean(offer), () => false);
  const [apple, setApple] = useState(false);
  useEffect(() => {
    const tablet = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    setApple((/iPhone|iPad/.test(navigator.userAgent) || tablet) && !navigator.standalone);
  }, []);
  if (apple) return <p className="quiet install">To install Vmitr on this device, tap Share, then Add to Home Screen.</p>;
  if (!ready) return null;
  return <button type="button" className={className} onClick={async () => { const window = offer; offer = null; await window.prompt(); tell(); }}>Install the app</button>;
}
