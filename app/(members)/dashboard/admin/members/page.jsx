import Link from 'next/link';
import { Card, Empty, News, PageHead, Tag } from '@/components/app/Bits';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, jobNames, memberStatus } from '@/lib/app/format';

export const metadata = { title: 'Manage members' };

const show = { active: 'Active', waiting: 'Not signed in yet', suspended: 'Suspended', left: 'Left', all: 'Everyone' };

export default async function AdminMembers({ searchParams }) {
  await requireAdmin();
  const query = await searchParams;
  const pick = query.show in show ? query.show : 'active';
  const words = String(query.q ?? '').trim().slice(0, 80);
  const like = `%${words.replace(/[\\%_]/g, '\\$&')}%`;
  const [chapters, rows] = await Promise.all([
    sql`select slug, name from chapters order by name`,
    sql`
      select m.id, m.name, m.company, m.email, m.status, m.is_admin, m.renews_on, m.auth_id is not null as signed, k.name as category, c.name as chapter, array(select job from jobs where member_id = m.id) as jobs
      from members m left join chapters c on c.id = m.chapter_id left join categories k on k.id = m.category_id
      where ${pick === 'all' ? sql`true` : pick === 'waiting' ? sql`m.status = 'active' and m.auth_id is null` : sql`m.status = ${pick}`}
        ${query.chapter ? sql`and c.slug = ${String(query.chapter)}` : sql``}
        ${words ? sql`and concat_ws(' ', m.name, m.company, m.email, m.phone, k.name) ilike ${like}` : sql``}
      order by m.name limit 500`,
  ]);
  return (
    <>
      <PageHead title="Members"><Link className="btn plain" href="/dashboard/admin/members/import">Import a list</Link><Link className="btn" href="/dashboard/admin/members/new">Add a member</Link></PageHead>
      <News done={query.done} />
      <form className="search" role="search">
        <input type="search" name="q" defaultValue={words} placeholder="Name, business, email, phone or category" aria-label="Search" />
        <select name="show" defaultValue={pick} aria-label="Status">{Object.entries(show).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
        <select name="chapter" defaultValue={query.chapter ?? ''} aria-label="Chapter"><option value="">All chapters</option>{chapters.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select>
        <button className="btn">Show</button>
      </form>
      <Card>
        {rows.length ? <div className="table"><table><thead><tr><th>Member</th><th>Chapter</th><th>Category</th><th>Role</th><th>Renewal</th><th>Status</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}><td><Link href={`/dashboard/admin/members/${row.id}`}>{row.name}</Link><br /><small>{row.company || row.email}</small></td><td>{row.chapter ?? '–'}</td><td>{row.category ?? '–'}</td><td>{[row.is_admin && 'Vmitr admin', ...row.jobs.map(job => jobNames[job])].filter(Boolean).join(', ') || 'Member'}</td><td>{day(row.renews_on) || '–'}</td><td><Tag kind={row.status === 'active' && !row.signed ? 'waiting' : row.status}>{row.status === 'active' && !row.signed ? 'Not signed in' : memberStatus[row.status]}</Tag></td></tr>)}</tbody></table></div> : <Empty>No members match.</Empty>}
      </Card>
    </>
  );
}
