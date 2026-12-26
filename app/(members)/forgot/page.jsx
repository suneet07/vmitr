import Link from 'next/link';
import { askForReset } from '../actions/account';
import { Field } from '@/components/app/Bits';
import Door from '@/components/app/Door';
import Form from '@/components/app/Form';

export const metadata = { title: 'Forgot password' };

export default function Forgot() {
  return (
    <Door title="Forgot your password?">
      <p className="quiet">Enter the email address you sign in with.</p>
      <Form action={askForReset} submit="Get a new link"><Field label="Email address"><input name="email" type="email" autoComplete="username" required /></Field></Form>
      <p style={{ marginTop: 18 }}><Link className="text-link" href="/sign-in">Back to sign in</Link></p>
    </Door>
  );
}
