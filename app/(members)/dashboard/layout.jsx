import { signOut } from '../actions/account';
import Bar from '@/components/app/Bar';
import { Face } from '@/components/app/Bits';
import { requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }) {
  const me = await requireMember();
  const [{ unread }] = await sql`select count(*)::int as unread from messages where to_id = ${me.id} and read_at is null`;
  return (
    <>
      <Bar unread={unread} chapter={me.chapter_slug} leads={me.jobs.length > 0} isAdmin={me.is_admin} name={me.name} face={<Face person={me} />} signOut={signOut} />
      <main>{children}</main>
    </>
  );
}
