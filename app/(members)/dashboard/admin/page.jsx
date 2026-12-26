import Link from 'next/link';
import { answerRequest } from '../../actions/admin';
import { Card, Empty, News, PageHead, Reach } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import Overview, { PeriodPick } from '@/components/app/Overview';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, number, plural } from '@/lib/app/format';
import { readPeriod } from '@/lib/app/stats';

export const metadata = { title: 'Admin' };

export default async function Admin({ searchParams }) {
  await requireAdmin();
  const { period: chosen, done } = await searchParams;
  const period = readPeriod(chosen ?? 'month');
  const [chapters, requests, renewals, [people]] = await Promise.all([
    sql`
      select c.name, c.slug, (select count(*)::int from members where chapter_id = c.id and status = 'active') as members,
        (select count(*)::int from referrals where chapter_id = c.id and given_on between ${period.from} and ${period.to}) as referrals,
        (select count(*)::int from one_to_ones where chapter_id = c.id and met_on between ${period.from} and ${period.to}) as meets,
        (select count(*)::int from visitors v join meetings m on m.id = v.meeting_id where v.chapter_id = c.id and v.status in ('attended', 'joined') and m.held_on between ${period.from} and ${period.to}) as visitors,
        (select round(100.0 * count(*) filter (where a.mark in ('present', 'late', 'substitute')) / nullif(count(*), 0))::int from attendance a join meetings m on m.id = a.meeting_id where m.chapter_id = c.id and m.status = 'submitted' and m.held_on between ${period.from} and ${period.to}) as attendance
      from chapters c where c.active order by c.name`,
    sql`select r.*, m.name, case r.field when 'name' then m.name when 'company' then m.company else k.name end as old, coalesce(n.name, r.value) as new
      from change_requests r join members m on m.id = r.member_id left join categories k on k.id = m.category_id left join categories n on r.field = 'category' and n.id::text = r.value
      where r.status = 'waiting' order by r.created_at`,
    sql`select m.id, m.name, m.phone, m.renews_on, c.name as chapter from members m left join chapters c on c.id = m.chapter_id where m.status = 'active' and m.renews_on <= india_today() + 30 order by m.renews_on limit 50`,
    sql`select (count(*) filter (where status = 'active'))::int as active, (count(*) filter (where status = 'active' and auth_id is null))::int as waiting from members`,
  ]);
  const step = !chapters.length
    ? { big: 'Add a chapter', text: 'Members join a chapter, so start there.', href: '/dashboard/admin/chapters/new', label: 'Create the first chapter' }
    : requests.length
      ? { big: plural(requests.length, 'request'), text: 'Members are waiting for an answer about their details.', href: '#requests', label: 'Answer them' }
      : people.waiting
        ? { big: `${number(people.waiting)} not signed in`, text: 'These members have not opened their account yet.', href: '/dashboard/admin/members?show=waiting', label: 'Send their links' }
        : { big: plural(people.active, 'member'), text: 'Nothing is waiting for you.', href: '/dashboard/admin/members/new', label: 'Add a member' };
  return (
    <>
      <PageHead title="All of Vmitr"><PeriodPick base="/dashboard/admin" period={period} /></PageHead>
      <News done={done} />
      <Overview who={{}} period={period} titles={{ referrals: 'Referrals in every chapter', visitors: 'Visitors who came' }} next={<><span>Next step</span><p className="big">{step.big}</p><p>{step.text}</p><Link className="btn" href={step.href}>{step.label}</Link></>} />
      <Card title="Chapters" action={<Link href="/dashboard/admin/chapters">Manage chapters</Link>}>
        {chapters.length ? <div className="table"><table><thead><tr><th>Chapter</th><th className="num">Members</th><th className="num">Referrals</th><th className="num">One-to-ones</th><th className="num">Visitors</th><th className="num">Attendance</th></tr></thead>
          <tbody>{chapters.map(row => <tr key={row.slug}><td><Link href={`/dashboard/chapter/${row.slug}`}>{row.name}</Link></td><td className="num">{number(row.members)}</td><td className="num">{number(row.referrals)}</td><td className="num">{number(row.meets)}</td><td className="num">{number(row.visitors)}</td><td className="num">{row.attendance === null ? '–' : `${row.attendance}%`}</td></tr>)}</tbody></table></div> : <Empty>No chapters yet.</Empty>}
      </Card>
      {requests.length > 0 && <Card className="requests" title="Changes members asked for"><ul className="list" id="requests">{requests.map(row => (
        <li key={row.id}><div className="who"><h3>{row.name}</h3><p>{{ name: 'Name', company: 'Business name', category: 'Category' }[row.field]}: {row.old || 'empty'} to {row.new}</p></div>
          <Form action={answerRequest} className="buttons" quiet><input type="hidden" name="id" value={row.id} /><button className="btn small" name="answer" value="approved">Approve</button><button className="btn plain small" name="answer" value="declined">Decline</button></Form></li>
      ))}</ul></Card>}
      <Card title="Renewals due within 30 days">
        {renewals.length ? <ul className="list">{renewals.map(row => <li key={row.id}><div className="who"><h3><Link href={`/dashboard/admin/members/${row.id}`}>{row.name}</Link></h3><p>{[row.chapter, day(row.renews_on)].filter(Boolean).join(' · ')}</p></div><Reach phone={row.phone} name={row.name} /></li>)}</ul> : <Empty>No renewals are due.</Empty>}
      </Card>
    </>
  );
}
