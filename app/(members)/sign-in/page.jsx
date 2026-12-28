import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { signIn } from '../actions/account';
import { Field } from '@/components/app/Bits';
import Door from '@/components/app/Door';
import Form from '@/components/app/Form';
import { Install } from '@/components/Pwa';
import { connected } from '@/lib/app/api';
import { currentMember } from '@/lib/app/auth';
import { memberLogin } from '@/lib/site';

export const metadata = { title: 'Login' };

export default async function SignIn() {
  await connection();
  if (!connected) redirect('/login');
  if (await currentMember()) redirect('/dashboard');
  return (
    <Door title="Welcome back">
      <p className="quiet">Log in to your Vmitr account.</p>
      <Form action={signIn} submit="Login" working="Logging in…">
        <Field label="Email address"><input name="email" type="email" autoComplete="username" required /></Field>
        <Field label="Password"><input name="password" type="password" autoComplete="current-password" required /></Field>
      </Form>
      <p style={{ marginTop: 18 }}><Link className="text-link" href="/forgot">Forgot your password?</Link></p>
      <p className="quiet" style={{ marginTop: 18 }}>Vmitr is by invitation. Your account opens with the link Vmitr sends you. For the old dashboard on vmitr.com, use the <a className="text-link" href={memberLogin}>old login</a>.</p>
      <Install className="btn plain wide-install" />
    </Door>
  );
}
