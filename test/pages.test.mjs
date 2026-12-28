/* Opens every page of the running website the way a browser would, signed in as different people, and follows the links it finds.
   Start Vmitr with its made-up members first (docker compose up), then run: npm test
   What the backend does is tested in backend/test. */
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { createChunks, stringToBase64URL } from '@supabase/ssr';

const site = process.env.TEST_SITE_URL || 'http://localhost:3000';
const backend = process.env.API_URL || 'http://localhost:4000';
const supabase = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://backend:9999'); /* as in compose.yaml */
const password = process.env.TEST_PASSWORD || 'vmitr-test-2026';

/* Signs in through the backend and keeps the answer in the cookie that the website reads */
async function signIn(email) {
  const reply = await fetch(`${backend}/api/auth/sign-in`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
  });
  assert.equal(reply.status, 200, `${email} could not sign in`);
  const tokens = await reply.json();
  const session = { ...tokens, token_type: 'bearer', expires_at: Math.floor(Date.now() / 1000) + 3000, user: {} };
  const name = `sb-${supabase.hostname.split('.')[0]}-auth-token`;
  const cookie = createChunks(name, `base64-${stringToBase64URL(JSON.stringify(session))}`)
    .map(part => `${part.name}=${part.value}`).join('; ');
  return visitor({ cookie });
}

const visitor = (headers = {}) => path => fetch(site + path, { redirect: 'manual', headers });
const unescape = text => text.replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&amp;', '&');

/* Two addresses that differ only in an id, a period or a page are the same page */
const kindOf = address => {
  const { pathname, searchParams } = new URL(address, site);
  return [pathname.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, '[id]'), ...[...searchParams.keys()].sort()].join(' ');
};

/* Follows every link inside the member area and returns the kinds of pages that opened */
async function walk(open, start) {
  const seen = new Set([kindOf(start)]);
  const waiting = [start];
  while (waiting.length) {
    const path = waiting.shift();
    const reply = await open(path);
    if (reply.status === 307) { /* staff without a chapter are sent from the member pages to the admin ones */
      assert.match(reply.headers.get('location'), /^\/dashboard\/(admin|region)$/, path);
      continue;
    }
    assert.equal(reply.status, 200, `${path} answered ${reply.status}`);
    if (!reply.headers.get('content-type').includes('text/html')) {
      await reply.arrayBuffer();
      continue;
    }
    const html = await reply.text();
    assert.match(html, /<h1/, `${path} has no heading`);
    for (const [, link] of html.matchAll(/href="(\/(?:dashboard|card|chapters|visit|apply|invoice)[^"#]*)"/g)) {
      const address = unescape(link);
      if (seen.has(kindOf(address))) continue;
      seen.add(kindOf(address));
      waiting.push(address);
    }
  }
  return seen;
}

/* The addresses of all pages in the code, such as /dashboard/chapter/[slug]/goals */
const written = readdirSync('app/(members)/dashboard', { recursive: true })
  .filter(file => file.endsWith('page.jsx'))
  .map(file => `/dashboard/${file}`.replaceAll('\\', '/').replace(/\/page\.jsx$/, ''));

const opened = new Set();
for (const [who, start] of [['asha', '/dashboard'], ['admin', '/dashboard/admin'], ['dev', '/dashboard'], ['ravi', '/dashboard/region'], ['tara', '/dashboard/region']]) {
  test(`every page ${who} can reach opens`, async () => {
    const open = await signIn(`${who}@example.com`);
    for (const kind of await walk(open, start)) opened.add(kind.split(' ')[0].replace(/(chapter|chapters|visit|apply)\/(arambh|shubarambh|test-chapter-east)/, '$1/[slug]'));
  });
}

test('no page was missed', () => {
  assert.deepEqual(written.filter(page => !opened.has(page)), []);
});

test('a member cannot open the leaders’ and admins’ pages', async () => {
  const open = await signIn('dev@example.com');
  for (const path of ['/dashboard/admin', '/dashboard/region', '/dashboard/chapter/arambh/money', '/dashboard/admin/members', '/dashboard/admin/payments/download?from=2026-01-01&to=2026-12-31', '/dashboard/chapter/arambh', '/dashboard/chapter/arambh/scores']) {
    assert.doesNotMatch(await (await open(path)).text(), /example\.com|Asha/, path);
  }
});

test('without signing in, the member area leads to the sign-in page', async () => {
  const open = visitor();
  const reply = await open('/dashboard/members');
  assert.match(reply.headers.get('location') ?? await reply.text(), /\/sign-in/);
});

test('the public pages open', async () => {
  const open = visitor();
  for (const path of ['/', '/about', '/membership', '/arambh', '/shubarambh', '/contact', '/privacy', '/forgot', '/apply', '/apply/arambh', '/visit/arambh', '/chapters/arambh']) {
    assert.equal((await open(path)).status, 200, path);
  }
});
