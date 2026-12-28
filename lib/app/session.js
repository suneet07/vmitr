import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/* The signed-in person's session, kept in cookies */
async function session() {
  const jar = await cookies();
  return createServerClient(url, publicKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: list => {
        try {
          list.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          /* Pages cannot set cookies; proxy.js renews them */
        }
      },
    },
  }).auth;
}

/* The token that tells the backend who is asking. The backend checks it; nothing here trusts what is inside. */
export async function accessToken() {
  const { data } = await (await session()).getSession();
  return data.session?.access_token;
}

/* Keeps the tokens the backend returned after a sign-in */
export async function startSession({ access_token, refresh_token }) {
  const { error } = await (await session()).setSession({ access_token, refresh_token });
  if (error) throw error;
}

export async function endSession() {
  await (await session()).signOut({ scope: 'local' });
}
