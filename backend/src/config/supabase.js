import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

const options = { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } };

/* A fresh client for each sign-in, so one person's session never reaches another request */
export const authClient = () => createClient(env.supabase.url, env.supabase.publicKey, options).auth;

/* Checks a visitor's token. It keeps no session, so one client serves everyone. */
const checker = authClient();

/* The login behind an access token, or null when the token is wrong or too old */
export async function loginOf(token) {
  const { data } = await checker.getClaims(token);
  return data?.claims?.sub ?? null;
}

/* Full rights over logins: creates them, changes passwords, removes them */
export const loginAdmin = () => createClient(env.supabase.url, env.supabase.secretKey, options).auth.admin;
