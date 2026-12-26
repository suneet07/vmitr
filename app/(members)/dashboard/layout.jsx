import { signOut } from '../actions/account';
import Side from '@/components/app/Side';
import { Offline } from '@/components/Pwa';
import { Face } from '@/components/app/Bits';
import { requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }) {
  const me = await requireMember();
  const [{ unread }] = await sql`select count(*)::int as unread from messages where to_id = ${me.id} and read_at is null`;
  return (
    <div className="app">
      <Side unread={unread} chapter={me.chapter_slug} jobs={me.jobs} isAdmin={me.is_admin} name={me.name} face={<Face person={me} />} signOut={signOut} />
      <main><Offline />{children}</main>
    </div>
  );
}
