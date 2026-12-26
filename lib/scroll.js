/* The running Lenis instance, shared by links and sections */
let lenis = null;

export const setLenis = instance => { lenis = instance; };

/* A section can ask the wheel to wait: `limit` gives the furthest scroll position allowed right now,
   or null. Links, keys, the scrollbar and touch are never held. */
let limit = null;

export const setLimit = ask => { limit = ask; };

export function holdWheel(data) {
  const furthest = data.event.type === 'wheel' && data.deltaY > 0 && !data.event.ctrlKey && limit?.();
  if (typeof furthest !== 'number' || !lenis) return;
  const left = furthest - lenis.targetScroll;
  if (data.deltaY > left) data.deltaY = Math.max(.01, left); /* never 0, or the browser scrolls by itself */
}

export function scrollToTarget(target, { instant = false } = {}) {
  if (lenis) return lenis.scrollTo(target, { immediate: instant });
  if (typeof target === 'number') return window.scrollTo({ top: target, behavior: instant ? 'instant' : 'auto' });
  target.scrollIntoView({ behavior: instant ? 'instant' : 'auto' });
}
