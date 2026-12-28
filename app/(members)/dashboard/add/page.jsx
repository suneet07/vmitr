import Link from 'next/link';
import { Briefcase, Coffee, Handshake, UserPlus } from '@phosphor-icons/react/dist/ssr';
import { PageHead } from '@/components/app/Bits';
import { requireChapterMember } from '@/lib/app/auth';

export const metadata = { title: 'Add an entry' };

const kinds = [
  { href: '/dashboard/add/referral', icon: Handshake, title: 'Give a referral', text: 'Introduce a customer to a member of your chapter.' },
  { href: '/dashboard/add/business', icon: Briefcase, title: 'Record business', text: 'Thank the member whose introduction brought you work.' },
  { href: '/dashboard/add/one-to-one', icon: Coffee, title: 'Record a one-to-one', text: 'Note a meeting with another member. You both get credit.' },
  { href: '/dashboard/visitors', icon: UserPlus, title: 'Invite a visitor', text: 'Bring someone to the next meeting.' },
];

export default async function Add() {
  await requireChapterMember();
  return <><PageHead title="What would you like to add?" /><div className="people">{kinds.map(({ href, icon: Icon, title, text }) => <Link key={href} className="card" href={href}><Icon size={30} /><h2>{title}</h2><p className="quiet">{text}</p></Link>)}</div></>;
}
