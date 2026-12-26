/* Starts Vmitr inside Docker: brings the database up to date, adds made-up members the first time, then opens the website.
   Only for trying things out on one computer. The passwords here are examples and are not used anywhere else. */
import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
import http from 'node:http';

/* The website expects Supabase's address, where sign-in lives under /auth/v1. This passes those calls on to the sign-in service. */
const auth = new URL(process.env.AUTH_URL);
http.createServer((request, response) => {
  const passed = http.request({ hostname: auth.hostname, port: auth.port, method: request.method, path: request.url.replace(/^\/auth\/v1/, '') || '/', headers: { ...request.headers, host: auth.host } }, answer => {
    response.writeHead(answer.statusCode, answer.headers);
    answer.pipe(response);
  });
  passed.on('error', () => response.writableEnded || response.writeHead(502).end());
  request.pipe(passed);
}).listen(9999, '127.0.0.1');

/* A key that lets the website create logins, signed with the sign-in service's own secret */
const part = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const token = role => {
  const body = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ role, iss: 'supabase', iat: 1735689600, exp: 2051222400 })}`;
  return `${body}.${createHmac('sha256', process.env.AUTH_SECRET).update(body).digest('base64url')}`;
};
const env = { ...process.env, SUPABASE_SECRET_KEY: token('service_role') };

const ready = () => fetch(new URL('/health', auth)).then(answer => answer.ok, () => false);
for (let tries = 0; !(await ready()); tries++) {
  if (tries > 60) throw new Error('The sign-in service did not start. Try: docker compose down, then docker compose up');
  await new Promise(done => setTimeout(done, 1000));
}

/* Runs beside the small server above, so it must not block it */
const run = (...args) => new Promise(done => spawn('node', args, { env, stdio: 'inherit' }).on('exit', done));
if (await run('scripts/migrate.mjs', '--now')) process.exit(1);
await run('scripts/seed.mjs', '--if-empty');

console.log('\nVmitr is ready: open http://localhost:3000\n');
const site = spawn('node', ['node_modules/next/dist/bin/next', 'start'], { env, stdio: 'inherit' });
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => site.kill(signal));
site.on('exit', code => process.exit(code ?? 0));
