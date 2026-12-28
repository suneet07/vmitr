import { signOut } from '../actions/account';
import Side from '@/components/app/Side';
import { Offline } from '@/components/Pwa';
import { Face } from '@/components/app/Bits';
import { load } from '@/lib/app/api';
import { requireMember } from '@/lib/app/auth';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }) {
  const me = await requireMember();
  const { messages: unread } = await load('/me/counts');
  return (
    <div className="app">
      <Side unread={unread} chapter={me.chapter_slug} jobs={me.jobs} cares={me.looks_after} isAdmin={me.is_admin} name={me.name} face={<Face person={me} />} signOut={signOut} />
      <main><Offline />{children}</main>
    </div>
  );
}
