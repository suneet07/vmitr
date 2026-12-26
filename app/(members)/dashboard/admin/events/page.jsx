import Link from 'next/link';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import EventForm from '@/components/app/EventForm';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, plural, rupees } from '@/lib/app/format';

export const metadata = { title: 'Events' };

export default async function AdminEvents() {
  await requireAdmin();
  const rows = await sql`select e.*, c.name as chapter, (select count(*)::int from bookings where event_id = e.id) as booked from events e left join chapters c on c.id = e.chapter_id order by e.held_on desc limit 200`;
  return (
    <>
      <PageHead title="Events" />
      <Card title="Add an event"><EventForm /></Card>
      <Card title="All events">{rows.length ? <ul className="list">{rows.map(row => <li key={row.id}><div className="who"><h3><Link href={`/dashboard/admin/events/${row.id}`}>{row.title}</Link></h3><p>{[day(row.held_on), row.chapter ?? 'Everyone', row.price ? rupees(row.price) : 'Free'].join(' · ')}</p></div>{row.cancelled ? <Tag kind="late">Cancelled</Tag> : <span>{plural(row.booked, 'booking')}</span>}</li>)}</ul> : <Empty>No events yet.</Empty>}</Card>
    </>
  );
}
