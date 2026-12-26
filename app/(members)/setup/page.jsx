import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { setUp } from '../actions/account';
import { Field } from '@/components/app/Bits';
import Door from '@/components/app/Door';
import Form from '@/components/app/Form';
import NewPassword from '@/components/app/NewPassword';
import { connected, sql } from '@/lib/app/db';

export const metadata = { title: 'Set up Vmitr' };

/* Only there until the first admin exists */
export default async function Setup() {
  await connection();
  if (!connected || !process.env.SETUP_CODE || (await sql`select from members where is_admin and auth_id is not null limit 1`).length) notFound();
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
