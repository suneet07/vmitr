/* Stands in for Supabase's sign-in service: just enough of it for the backend to sign people in and manage logins.
   Like the real one, it keeps its logins and sessions in the schema "auth". */
import { createHmac, randomUUID } from 'node:crypto';
import http from 'node:http';

const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');

export async function startLoginServer(sql) {
  await sql`create schema auth`;
  await sql`create table auth.users (id uuid primary key, email text unique, password text)`;
  await sql`create table auth.sessions (id uuid primary key, user_id uuid references auth.users on delete cascade)`;

  const sign = text => createHmac('sha256', 'only-this-test-knows').update(text).digest('base64url');
  const tokenFor = (session, user) => {
    const text = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({
      sub: user, session_id: session, exp: Math.floor(Date.now() / 1000) + 3600, aud: 'authenticated',
    })}`;
    return `${text}.${sign(text)}`;
  };
  /* The session in a token, or null when anyone changed the token */
  const sessionIn = request => {
    const [head, payload, signature] = (request.headers.authorization ?? '').replace('Bearer ', '').split('.');
    return payload && signature === sign(`${head}.${payload}`) ? JSON.parse(Buffer.from(payload, 'base64url')).session_id : null;
  };
  const view = user => ({ id: user.id, email: user.email, aud: 'authenticated', role: 'authenticated' });

  const answer = async (request, body) => {
    const path = request.url.replace(/^\/auth\/v1/, '').split('?')[0];
    if (path === '/token') {
      const [user] = await sql`select * from auth.users where email = ${body.email} and password = ${body.password}`;
      if (!user) return [400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' }];
      const session = randomUUID();
      await sql`insert into auth.sessions values (${session}, ${user.id})`;
      return [200, {
        access_token: tokenFor(session, user.id), refresh_token: randomUUID(), token_type: 'bearer', expires_in: 3600, user: view(user),
      }];
    }
    if (path === '/user') {
      const session = sessionIn(request);
      const [user] = session ? await sql`select u.* from auth.users u join auth.sessions s on s.user_id = u.id where s.id = ${session}` : [];
      return user ? [200, view(user)] : [403, { code: 403, error_code: 'bad_jwt', msg: 'invalid JWT' }];
    }
    if (path === '/logout') {
      const session = sessionIn(request);
      if (request.url.includes('scope=others')) {
        await sql`delete from auth.sessions where id <> ${session} and user_id = (select user_id from auth.sessions where id = ${session})`;
      } else await sql`delete from auth.sessions where id = ${session}`;
      return [204];
    }
    /* Only the secret key may manage logins */
    if (path.startsWith('/admin/') && request.headers.authorization !== `Bearer ${process.env.SUPABASE_SECRET_KEY}`) {
      return [401, { code: 401, error_code: 'no_authorization', msg: 'Not allowed' }];
    }
    const id = path.split('/')[3];
    if (path === '/admin/users' && request.method === 'POST') {
      const [taken] = await sql`select from auth.users where email = ${body.email}`;
      if (taken) return [422, { code: 422, error_code: 'email_exists', msg: 'Email taken' }];
      const user = { id: randomUUID(), email: body.email, password: body.password };
      await sql`insert into auth.users ${sql(user)}`;
      return [200, view(user)];
    }
    if (path === '/admin/generate_link') {
      const [user] = await sql`select * from auth.users where email = ${body.email}`;
      return user ? [200, view(user)] : [404, { code: 404, error_code: 'user_not_found', msg: 'User not found' }];
    }
    if (id && request.method === 'GET') {
      const [user] = await sql`select * from auth.users where id = ${id}`;
      return user ? [200, view(user)] : [404, { code: 404, error_code: 'user_not_found', msg: 'User not found' }];
    }
    if (id && request.method === 'PUT') {
      const [taken] = body.email ? await sql`select from auth.users where email = ${body.email} and id <> ${id}` : [];
      if (taken) return [422, { code: 422, error_code: 'email_exists', msg: 'Email taken' }];
      const [user] = await sql`
        update auth.users set email = coalesce(${body.email ?? null}, email), password = coalesce(${body.password ?? null}, password)
        where id = ${id} returning *`;
      return [200, view(user)];
    }
    if (id && request.method === 'DELETE') {
      await sql`delete from auth.users where id = ${id}`;
      return [200, {}];
    }
    return [404, { msg: `Not part of the test login server: ${request.method} ${path}` }];
  };

  const server = http.createServer(async (request, response) => {
    let text = '';
    for await (const part of request) text += part;
    const [status, body] = await answer(request, text ? JSON.parse(text) : {}).catch(error => [500, { msg: String(error) }]);
    response.writeHead(status, { 'content-type': 'application/json' }).end(body && JSON.stringify(body));
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  return { server, url: `http://127.0.0.1:${server.address().port}`, tokenFor };
}
