/* Lets Vmitr be installed as an app and open without internet.
   Devices are shared, so only the public website is ever kept here. Member, chapter and admin pages, applications, invoices,
   contact cards and members' photos always come from the internet, and are never stored by this file.
   After changing this file, raise the number below: every device then throws away what it kept. */
const KEPT = 'vmitr-1';
const PAGES = ['/', '/about', '/membership', '/arambh', '/shubarambh', '/contact'];
const OFFLINE = '/app/offline.html';
const MOST = 250; /* files kept at once; the oldest go first */

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(prepare());
});

/* The offline page must arrive. The website pages, with the code they need, are kept when they can be. */
async function prepare() {
  const cache = await caches.open(KEPT);
  await cache.addAll([OFFLINE, '/img/logo.png']);
  await Promise.allSettled(PAGES.map(async page => {
    const answer = await fetch(page, { credentials: 'omit' });
    if (!keepable(answer)) return;
    const files = new Set((await answer.clone().text()).match(/\/_next\/static\/[^"'\\\s)?]+\.(?:js|css|woff2)/g));
    await cache.put(page, answer);
    await Promise.allSettled([...files].map(async file => (await cache.match(file)) || cache.add(file)));
  }));
}

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name !== KEPT) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate') event.respondWith(page(event, url));
  else if (url.pathname.startsWith('/_next/static/')) event.respondWith(keptFirst(event)); /* its address changes when it changes */
  else if (url.pathname.startsWith('/img/') || (url.pathname === '/_next/image' && url.searchParams.get('url')?.startsWith('/img/'))) event.respondWith(newestFirst(event));
});

const keepable = answer => answer.ok && !answer.redirected && answer.type === 'basic';

async function keep(key, answer) {
  const cache = await caches.open(KEPT);
  await cache.put(key, answer);
  const kept = await cache.keys();
  const spare = kept.filter(({ url }) => ![...PAGES, OFFLINE].includes(new URL(url).pathname));
  await Promise.all(spare.slice(0, Math.max(0, kept.length - MOST)).map(old => cache.delete(old)));
}

async function page(event, url) {
  const open = PAGES.includes(url.pathname);
  try {
    const answer = await fetch(event.request);
    if (open && keepable(answer)) event.waitUntil(keep(url.pathname, answer.clone()));
    return answer;
  } catch {
    return (open && await caches.match(url.pathname)) || caches.match(OFFLINE);
  }
}

async function keptFirst(event) {
  const kept = await caches.match(event.request);
  if (kept) return kept;
  const answer = await fetch(event.request);
  if (keepable(answer)) event.waitUntil(keep(event.request, answer.clone()));
  return answer;
}

/* The website's own pictures can be replaced under the same name, so the newest one wins */
async function newestFirst(event) {
  try {
    const answer = await fetch(event.request);
    if (keepable(answer)) event.waitUntil(keep(event.request, answer.clone()));
    return answer;
  } catch {
    return (await caches.match(event.request)) || Response.error();
  }
}
