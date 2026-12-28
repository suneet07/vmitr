import Link from 'next/link';
import { answerRequest } from '../../actions/admin';
import { Card, Empty, News, PageHead, Reach } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import Overview, { PeriodPick } from '@/components/app/Overview';
import Table from '@/components/app/Table';
import { load } from '@/lib/app/api';
import { day, number, plural } from '@/lib/app/format';

export const metadata = { title: 'Admin' };

export default async function Admin({ searchParams }) {
  const { period: chosen, done } = await searchParams;
  const { period, periods, overview, chapters, requests, renewals, people, waiting } = await load('/admin/dashboard', { period: chosen });
  const step = !chapters.length
    ? { big: 'Add a chapter', text: 'Members join a chapter, so start there.', href: '/dashboard/admin/chapters/new', label: 'Create the first chapter' }
    : requests.length
      ? { big: `${plural(requests.length, 'request')} to answer`, text: 'Members are waiting for an answer about their details.', href: '#requests', label: 'Answer them' }
      : waiting.applications
        ? { big: `${plural(waiting.applications, 'application')} to decide`, text: 'These people are waiting for an answer.', href: '/dashboard/admin/applications', label: 'Look at them' }
        : people.waiting
          ? { big: `${plural(people.waiting, 'member has', 'members have')} not signed in`, text: 'These members have not opened their account yet.', href: '/dashboard/admin/members?show=waiting', label: 'Send their links' }
          : waiting.payments
            ? { big: `${plural(waiting.payments, 'payment')} still open`, text: 'Send a reminder, or record the ones paid in cash, by UPI, bank or cheque.', href: '/dashboard/admin/payments', label: 'See the payments' }
            : { big: plural(people.active, 'member'), text: 'Nothing is waiting for you.', href: '/dashboard/admin/members/new', label: 'Add a member' };
  return (
    <>
      <PageHead title="All of Vmitr"><PeriodPick base="/dashboard/admin" period={period} periods={periods} /></PageHead>
      <News done={done} />
      <Overview numbers={overview} period={period} titles={{ referrals: 'Referrals given', visitors: 'Visitors who came' }} step={step} />
      <Card title="Chapters" action={<Link href="/dashboard/admin/chapters">Manage chapters</Link>}>
        {chapters.length ? <Table><thead><tr><th>Chapter</th><th className="num">Members</th><th className="num">Referrals</th><th className="num">One-to-ones</th><th className="num">Visitors</th><th className="num">Attendance</th></tr></thead>
          <tbody>{chapters.map(row => <tr key={row.slug}><td><Link href={`/dashboard/chapter/${row.slug}`}>{row.name}</Link></td><td className="num">{number(row.members)}</td><td className="num">{number(row.referrals)}</td><td className="num">{number(row.meets)}</td><td className="num">{number(row.visitors)}</td><td className="num">{row.attendance === null ? '–' : `${row.attendance}%`}</td></tr>)}</tbody></Table> : <Empty>No chapters yet.</Empty>}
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
