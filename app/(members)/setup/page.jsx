import { connection } from 'next/server';
import { setUp } from '../actions/account';
import { Field } from '@/components/app/Bits';
import Door from '@/components/app/Door';
import Form from '@/components/app/Form';
import NewPassword from '@/components/app/NewPassword';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Set up Vmitr' };

/* Only there until the first admin exists */
export default async function Setup() {
  await connection();
  await load('/auth/setup');
  return (
    <Door title="Set up Vmitr">
      <p className="quiet">This creates the first admin. The page closes once that is done.</p>
      <Form action={setUp} submit="Create the admin account">
        <Field label="Setup code"><input name="code" type="password" autoComplete="off" required /></Field>
        <Field label="Your name"><input name="name" autoComplete="name" required maxLength={100} /></Field>
        <Field label="Email address"><input name="email" type="email" autoComplete="username" required /></Field>
        <NewPassword />
      </Form>
    </Door>
  );
}
