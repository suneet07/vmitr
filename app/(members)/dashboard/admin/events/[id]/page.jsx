import { notFound } from 'next/navigation';
import { cancelEvent, saveCame } from '../../../../actions/office';
import { Card, Empty, PageHead, Reach, Tag } from '@/components/app/Bits';
import EventForm from '@/components/app/EventForm';
import Form from '@/components/app/Form';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { today } from '@/lib/app/format';
import { isId } from '@/lib/app/forms';

export const metadata = { title: 'Event' };

export default async function AdminEvent({ params }) {
  await requireAdmin();
  const { id } = await params;
  const [event] = isId(id) ? await sql`select * from events where id = ${id}` : [];
  if (!event) notFound();
  const people = await sql`select b.id, b.came, m.name, m.phone, p.status from bookings b join members m on m.id = b.member_id left join payments p on p.booking_id = b.id and p.status <> 'cancelled' where b.event_id = ${id} order by m.name`;
  const hidden = <input type="hidden" name="id" value={id} />;
  const started = event.held_on <= today();
  const row = person => <>{person.status && <Tag kind={person.status === 'paid' ? 'won' : 'waiting'}>{person.status === 'paid' ? 'Paid' : 'Not paid yet'}</Tag>}<Reach phone={person.phone} name={person.name} /></>;
  return (
    <>
      <PageHead title={event.title}>{event.cancelled && <Tag kind="late">Cancelled</Tag>}</PageHead>
      <Card title={started ? 'Who came?' : 'Who booked'}>{!people.length ? <Empty>No one booked yet.</Empty> : started && !event.cancelled
        ? <Form action={saveCame} submit="Save" className="stack">{hidden}<ul className="list">{people.map(person => <li key={person.id}><label className="tick who"><input type="checkbox" name="came" value={person.id} defaultChecked={person.came} />{person.name}</label>{row(person)}</li>)}</ul></Form>
        : <ul className="list">{people.map(person => <li key={person.id}><div className="who"><h3>{person.name}</h3></div>{row(person)}</li>)}</ul>}</Card>
      {!event.cancelled && <><Card title="Details"><EventForm event={event} /></Card><Card title="Cancel the event"><Form action={cancelEvent} submit="Cancel this event" tone="danger">{hidden}<p className="quiet wide">Open payments are cancelled too. Money already received has to be paid back by hand.</p></Form></Card></>}
    </>
  );
}
