import { CalendarCheck, LockKey, ShieldCheck, UserCheck } from '@phosphor-icons/react/dist/ssr';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Button from '@/components/Button';
import Go from '@/components/Go';
import Light from '@/components/Light';
import { connected } from '@/lib/app/db';
import { memberLogin } from '@/lib/site';

export const metadata = {
  title: 'Member Login',
  description: 'Sign in to your Vmitr member dashboard.',
};

const perks = [
  { icon: UserCheck, text: 'Verified professional network' },
  { icon: CalendarCheck, text: 'Smart meeting scheduler' },
  { icon: LockKey, text: 'Admin-controlled access' },
  { icon: ShieldCheck, text: 'Secure two-factor authentication' },
];

/* Opens the new member area once its database is connected. Until then, members sign in on the existing Vmitr system. */
export default async function Login() {
  await connection();
  if (connected) redirect('/sign-in');
  return (
    <main id="home">
      <section className="hero sub login-hero" aria-label="Member login">
        <Light low />
        <div className="plan-copy">
          <h1>Your network awaits you</h1>
          <p className="intro">Access your exclusive business community and schedule meetings with top professionals.</p>
          <ul className="perks">{perks.map(({ icon: Icon, text }) => <li key={text}><Icon className="icon" />{text}</li>)}</ul>
        </div>
        <div className="card signin">
          <h2>Welcome back</h2>
          <p>Your dashboard opens on the secure Vmitr member site. You can sign in there with your email, Google or Facebook, or reset your password.</p>
          <Button href={memberLogin}>Sign in to your dashboard</Button>
          <div className="invite-only">
            <h3>Need access?</h3>
            <p>This is an invite-only platform, and only administrators can create new accounts. Contact your admin, or ask us about joining.</p>
            <Go href="/contact">Contact Vmitr</Go>
          </div>
        </div>
      </section>
    </main>
  );
}
