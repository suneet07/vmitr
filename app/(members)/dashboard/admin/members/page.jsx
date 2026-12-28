import Link from 'next/link';
import { Card, Empty, News, PageHead, Tag } from '@/components/app/Bits';
import Table from '@/components/app/Table';
import { load } from '@/lib/app/api';
import { day, jobNames, memberStatus } from '@/lib/app/format';

export const metadata = { title: 'Manage members' };

const show = { active: 'Active', waiting: 'Not signed in yet', suspended: 'Suspended', left: 'Left', all: 'Everyone' };

export default async function AdminMembers({ searchParams }) {
  const query = await searchParams;
  const { show: pick, words, chapter, chapters, rows } = await load('/admin/members', query);
  return (
    <>
      <PageHead title="Members"><Link className="btn plain" href="/dashboard/admin/members/import">Import a list</Link><Link className="btn" href="/dashboard/admin/members/new">Add a member</Link></PageHead>
      <News done={query.done} />
      <form className="search" role="search">
        <input type="search" name="q" defaultValue={words} placeholder="Name, business, email, phone or category" aria-label="Search" />
        <select name="show" defaultValue={pick} aria-label="Status">{Object.entries(show).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
        <select name="chapter" defaultValue={chapter} aria-label="Chapter"><option value="">All chapters</option>{chapters.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select>
        <button className="btn">Show</button>
      </form>
      <Card>
        {rows.length ? <Table><thead><tr><th>Member</th><th>Chapter</th><th>Category</th><th>Role</th><th>Renewal</th><th>Status</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}><td><Link href={`/dashboard/admin/members/${row.id}`}>{row.name}</Link><br /><small>{row.company || row.email}</small></td><td>{row.chapter ?? '–'}</td><td>{row.category ?? '–'}</td><td>{[row.is_admin && 'Vmitr admin', row.manages && 'Regional manager', row.advises && 'Chapter adviser', ...row.jobs.map(job => jobNames[job])].filter(Boolean).join(', ') || 'Member'}</td><td>{day(row.renews_on) || '–'}</td><td><Tag kind={row.status === 'active' && !row.signed ? 'waiting' : row.status}>{row.status === 'active' && !row.signed ? 'Not signed in' : memberStatus[row.status]}</Tag></td></tr>)}</tbody></Table> : <Empty>No members match.</Empty>}
      </Card>
    </>
  );
}
