import { createHash, randomBytes } from 'node:crypto';
import { transaction } from '../../config/database.js';
import { env, mailReady } from '../../config/env.js';
import { authClient, loginAdmin } from '../../config/supabase.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import { sameSecret } from '../../utils/secrets.js';
import { record } from '../activity/activity.service.js';
import { tell } from '../emails/emails.service.js';
import * as model from './auth.model.js';

const hash = token => createHash('sha256').update(token).digest('hex');

/* Signs in with Supabase and returns the two tokens the website keeps in cookies.
   With onlyHere it also signs out every other device, for a new password. `wrong` is what a wrong password is answered with. */
export async function signIn({ email, password }, { onlyHere = false, wrong = 'The email address or password is not right.' } = {}) {
  if (await model.wrongTries(hash(email)) >= 5) {
    throw new Invalid('Too many wrong tries. Please wait 15 minutes, or ask for a new password.');
  }
  const client = authClient();
  const { data, error } = await client.signInWithPassword({ email, password });
  if (error?.status === 429) throw new Invalid('Too many tries. Please wait a few minutes.');
  if (error?.code === 'invalid_credentials') {
    await model.addWrongTry(hash(email));
    throw new Invalid(wrong);
  }
  if (error) throw error;
  if (!(await model.isActiveLogin(data.user.id))) {
    await client.signOut({ scope: 'local' });
    throw new Invalid('Your membership is not active. Please contact Vmitr.');
  }
  await model.clearTries(hash(email));
  if (onlyHere) {
    const ended = await client.signOut({ scope: 'others' });
    if (ended.error) throw ended.error;
  }
  return { access_token: data.session.access_token, refresh_token: data.session.refresh_token };
}

/* A one-time link for setting a password: a new one replaces any earlier one. Only a hash of it is kept. */
export async function passwordLink(memberId, hours) {
  const token = randomBytes(32).toString('base64url');
  await transaction(db => model.replaceLink(memberId, hash(token), hours, db));
  return `${env.siteUrl}/welcome?key=${token}`;
}

/* The answer is the same whether or not the address belongs to a member */
export async function forgot({ email }) {
  if (!mailReady) return 'Please ask your chapter leader or Vmitr for a new sign-in link.';
  const member = await model.findForReset(email);
  if (member) await tell('password', email, { name: member.name }, { href: await passwordLink(member.id, 1) });
  return 'If that address belongs to a member, a link is on its way. It works for one hour.';
}

/* Who a link belongs to. Looking does not use it up, so message apps that preview links cannot spoil it. */
export async function invitation(key) {
  const member = await model.findByLink(hash(key));
  if (!member) throw new NotFound('This link no longer works.');
  return { name: member.name, email: member.email, needs_consent: !member.consent_at };
}

/* Creates the login the first time, and changes its password after that. Goes through Supabase's own admin service,
   because the backend's database user has no access to the tables where Supabase keeps logins. */
async function setPassword(member, password) {
  const admin = loginAdmin();
  const create = () => admin.createUser({ email: member.email, password, email_confirm: true });
  let { data, error } = member.auth_id ? await admin.updateUserById(member.auth_id, { password }) : await create();
  if (error?.code === 'email_exists' && !member.auth_id) {
    /* Anyone can register an address with Supabase directly. Such a login opens nothing here, and must not block or outlive the invitation. */
    const stray = await admin.generateLink({ type: 'recovery', email: member.email }); /* only looks it up; no email is sent */
    if (stray.error) throw stray.error;
    const removed = await admin.deleteUser(stray.data.user.id);
    if (removed.error) throw removed.error;
    ({ data, error } = await create());
  }
  if (error?.code === 'weak_password') throw new Invalid('Please choose a stronger password.');
  if (error) throw error;
  await model.clearTries(hash(member.email));
  await model.saveLogin(member.id, data.user.id);
  await model.removeLinks(member.id);
}

export async function choosePassword({ key, consent, password }) {
  const member = await model.findByLink(hash(key));
  if (!member) throw new Invalid('This link has expired or was already used. Please ask for a new one.');
  if (!member.consent_at && !consent) throw new Invalid('Please read and accept the privacy notice.');
  await setPassword(member, password);
  return signIn({ email: member.email, password }, { onlyHere: true });
}

/* For someone who is signed in. The current password is asked for, so a phone left open is not enough to take over an account,
   and wrong ones count towards the same limit as on the login page. */
export async function changePassword(me, { current, password }) {
  await signIn({ email: me.email, password: current }, { wrong: 'Your current password is not right.' });
  if (current === password) throw new Invalid('Please choose a password that is different from the current one.');
  await setPassword(me, password);
  const session = await signIn({ email: me.email, password }, { onlyHere: true });
  return { session, message: 'Your password is changed. Your other devices are signed out.' };
}

/* The set-up page is only there until the first admin exists */
export async function setupIsOpen() {
  if (!env.setupCode || await model.adminExists()) throw new NotFound();
}

/* Creates the very first admin. Needs the SETUP_CODE set on the server, and stops working once an admin exists. */
export async function setUp({ code, name, email, password }) {
  if (env.setupCode.length < 12 || !sameSecret(env.setupCode, code)) throw new Invalid('The setup code is not right.');
  const member = await transaction(async db => {
    const admin = await model.firstAdmin(db);
    if (admin?.auth_id) throw new Invalid('Vmitr is already set up. Please sign in instead.');
    return admin ? model.updateAdmin(admin.id, { name, email }, db) : model.insertAdmin({ name, email }, db);
  });
  await setPassword(member, password);
  await record(member, 'Set up Vmitr and became the first admin');
  return signIn({ email, password }, { onlyHere: true });
}

export async function changeLoginEmail(login, email) {
  const { error } = await loginAdmin().updateUserById(login, { email, email_confirm: true });
  if (error?.code === 'email_exists') throw new Invalid('Another login already uses that email address.');
  if (error) throw error;
}

/* For someone who left Vmitr */
export async function removeLogin(member) {
  await model.removeLinks(member.id);
  if (!member.auth_id) return;
  const { error } = await loginAdmin().deleteUser(member.auth_id);
  if (error && error.code !== 'user_not_found') throw error;
  await model.clearLogin(member.id);
}
