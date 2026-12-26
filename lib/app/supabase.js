import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

/* The signed-in person's session, kept in cookies */
export async function session() {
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
  });
}

/* Full rights over logins: creates them, changes passwords, removes them. Server only. */
export const loginAdmin = () => createClient(url, secretKey, { auth: { autoRefreshToken: false, persistSession: false } }).auth.admin;
