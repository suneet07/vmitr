'use client';

import { useGSAP } from '@gsap/react';
import { startMotion } from '@/lib/motion';

/* Next.js mounts a fresh template for every page, so each page starts and cleans up its own motion */
export default function Template({ children }) {
  useGSAP(() => startMotion());
  return children;
}
