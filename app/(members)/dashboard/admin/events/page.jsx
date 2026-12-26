import Link from 'next/link';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import EventForm from '@/components/app/EventForm';
import { load } from '@/lib/app/api';
import { day, plural, rupees } from '@/lib/app/format';

export const metadata = { title: 'Events' };

export default async function AdminEvents() {
  const { rows, chapters } = await load('/admin/events');
  return (
    <>
      <PageHead title="Events" />
      <Card title="Add an event"><EventForm chapters={chapters} /></Card>
      <Card title="All events">{rows.length ? <ul className="list">{rows.map(row => <li key={row.id}><div className="who"><h3><Link href={`/dashboard/admin/events/${row.id}`}>{row.title}</Link></h3><p>{[day(row.held_on), row.chapter ?? 'Everyone', row.price ? rupees(row.price) : 'Free'].join(' · ')}</p></div>{row.cancelled ? <Tag kind="late">Cancelled</Tag> : <span>{plural(row.booked, 'booking')}</span>}</li>)}</ul> : <Empty>No events yet.</Empty>}</Card>
    </>
  );
}
