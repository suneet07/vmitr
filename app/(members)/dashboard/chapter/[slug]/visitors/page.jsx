import { addVisitor, moveVisitor } from '../../../../actions/chapter';
import { AutoSave } from '@/components/app/Auto';
import { Card, Empty, Field, PageHead, Reach, Tabs, Tag } from '@/components/app/Bits';
import CopyButton from '@/components/app/CopyButton';
import Form from '@/components/app/Form';
import { holds, requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, longDay, time, visitorStatus } from '@/lib/app/format';
import { planMeetings } from '@/lib/app/meetings';
import { siteUrl } from '@/lib/app/people';

export const metadata = { title: 'Chapter visitors' };

export default async function ChapterVisitors({ params, searchParams }) {
  const { slug } = await params;
  const { me, chapter } = await requireLeader(slug);
  const { stage } = await searchParams;
  const only = stage in visitorStatus ? stage : null;
  await planMeetings(chapter.id);
  const [counts, rows, meetings, members] = await Promise.all([
    sql`select status, count(*)::int as count from visitors where chapter_id = ${chapter.id} group by status`,
    sql`select v.*, w.held_on, w.start_time, w.venue, m.name as host from visitors v join meetings w on w.id = v.meeting_id left join members m on m.id = v.invited_by where v.chapter_id = ${chapter.id} ${only ? sql`and v.status = ${only}` : sql``} order by w.held_on desc, v.name limit 300`,
    sql`select id, held_on from meetings where chapter_id = ${chapter.id} and status = 'planned' order by held_on desc limit 8`,
    sql`select id, name from members where chapter_id = ${chapter.id} and status = 'active' order by name`,
  ]);
  const base = `/dashboard/chapter/${slug}/visitors`;
  const total = key => counts.find(row => row.status === key)?.count ?? 0;
  const hosts = holds(me, 'visitors');
  const reminder = row => (row.status === 'attended' ? `Hello ${row.name}, thank you for visiting the ${chapter.name} chapter of Vmitr. How did you find the meeting?` : row.status === 'missed' ? `Hello ${row.name}, we missed you at the Vmitr meeting. Would you like to come to the next one?` : `Hello ${row.name}, we look forward to seeing you at the Vmitr meeting on ${longDay(row.held_on)}, ${time(row.start_time)}, ${row.venue}. Please bring your visiting cards.`);
  return (
    <>
      <PageHead title="Visitors"><CopyButton text={`${siteUrl()}/visit/${slug}`} label="Copy the booking link" /></PageHead>
      <Tabs items={[{ href: base, label: `All ${counts.reduce((sum, row) => sum + row.count, 0)}`, on: !only }, ...Object.entries(visitorStatus).map(([key, label]) => ({ href: `${base}?stage=${key}`, label: `${label} ${total(key)}`, on: only === key }))]} />
      <Card>
        {rows.length ? <ul className="list">{rows.map(row => (
          <li key={row.id}>
            <div className="who"><h3>{row.name}</h3><p>{[row.company, row.business_type].filter(Boolean).join(' · ')}</p><p>{day(row.held_on)}{row.host && ` · Invited by ${row.host}`}</p></div>
            <Reach phone={row.phone} name={row.name} text={reminder(row)} />
            {hosts ? <AutoSave action={moveVisitor} name="status" value={row.status} options={visitorStatus} hidden={{ chapter: slug, id: row.id }} label={`Stage of ${row.name}`} /> : <Tag kind={row.status}>{visitorStatus[row.status]}</Tag>}
          </li>
        ))}</ul> : <Empty>No visitors here yet. Share the booking link, or add someone below.</Empty>}
      </Card>
      {hosts && <Card title="Add a visitor">
        <Form action={addVisitor} submit="Add the visitor" clear>
          <input type="hidden" name="chapter" value={slug} />
          <Field label="Name"><input name="name" required maxLength={100} /></Field>
          <Field label="Phone number"><input name="phone" type="tel" inputMode="tel" required /></Field>
          <Field label="Business name"><input name="company" maxLength={200} /></Field>
          <Field label="Type of business"><input name="business_type" maxLength={100} /></Field>
          <Field label="Email address"><input name="email" type="email" /></Field>
          <Field label="Invited by"><select name="invited_by"><option value="">No one in particular</option>{members.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
          <Field label="Meeting" wide><select name="meeting" required>{[...meetings].reverse().map(item => <option key={item.id} value={item.id}>{longDay(item.held_on)}</option>)}</select></Field>
        </Form>
      </Card>}
    </>
  );
}
