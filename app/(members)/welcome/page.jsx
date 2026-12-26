import Link from 'next/link';
import { choosePassword } from '../actions/account';
import Door from '@/components/app/Door';
import Form from '@/components/app/Form';
import NewPassword from '@/components/app/NewPassword';
import { connected } from '@/lib/app/db';
import { linkOwner } from '@/lib/app/people';

export const metadata = { title: 'Choose a password', referrer: 'no-referrer' };

/* Opening this page does not use up the link, so message apps that preview links cannot spoil it */
export default async function Welcome({ searchParams }) {
  const { key } = await searchParams;
  const member = connected && typeof key === 'string' ? await linkOwner(key) : null;
  if (!member) return <Door title="This link no longer works"><p>It may have expired or been used already. Please ask Vmitr for a new one, or <Link className="text-link" href="/sign-in">sign in</Link> if you have a password.</p></Door>;
  return (
    <Door title={`Welcome, ${member.name.split(' ')[0]}`}>
      <p className="quiet">You will sign in with {member.email}.</p>
      <Form action={choosePassword} submit="Open my account">
        <input type="hidden" name="key" value={key} />
        <input type="hidden" name="username" autoComplete="username" value={member.email} readOnly />
        <NewPassword />
        {!member.consent_at && <label className="tick"><input type="checkbox" name="consent" value="yes" required /><span>I have read the <Link className="text-link" href="/privacy" target="_blank">privacy notice</Link> and agree that Vmitr may use my details to run my membership and show them to other members.</span></label>}
      </Form>
    </Door>
  );
}
