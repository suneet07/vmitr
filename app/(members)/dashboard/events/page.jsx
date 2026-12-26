import { bookEvent, cancelBooking } from '../../actions/network';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import Pay from '@/components/app/Pay';
import { requireMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { longDay, money, plural, time } from '@/lib/app/format';
import { priceText, testPay } from '@/lib/app/money';
import { online } from '@/lib/app/razorpay';

export const metadata = { title: 'Events' };

export default async function Events() {
  const me = await requireMember();
  const list = past => sql`
    select e.*, c.name as chapter, b.id as booking, b.came, p.id as payment, p.status as paid, p.total, (select count(*)::int from bookings where event_id = e.id) as taken
    from events e left join chapters c on c.id = e.chapter_id left join bookings b on b.event_id = e.id and b.member_id = ${me.id} left join payments p on p.booking_id = b.id and p.status <> 'cancelled'
    where ${past ? sql`e.held_on < india_today() and b.id is not null` : sql`e.held_on >= india_today() and not e.cancelled and (e.chapter_id is null or e.chapter_id = ${me.chapter_id})`} order by e.held_on ${past ? sql`desc limit 50` : sql``}`;
  const [coming, past] = await Promise.all([list(false), list(true)]);
  for (const row of coming) row.cost = row.price ? await priceText(row.price) : 'Free';
  return (
    <>
      <PageHead title="Events" />
      {coming.length ? <div className="people">{coming.map(row => (
        <article className="card" key={row.id}>
          <div><h2>{row.title}</h2><p className="quiet">{longDay(row.held_on)}, {time(row.start_time)}<br />{row.place}</p></div>
          {row.about && <p style={{ whiteSpace: 'pre-line' }}>{row.about}</p>}
          <p className="quiet">{[row.chapter ? `${row.chapter} chapter` : 'All of Vmitr', row.cost, row.seats && `${plural(Math.max(0, row.seats - row.taken), 'place')} left`, row.learning_hours > 0 && `${plural(row.learning_hours, 'learning hour')}`].filter(Boolean).join(' · ')}</p>
          {row.booking ? <><p><Tag kind="won">You have a place</Tag></p>{row.paid === 'due' && <><Pay id={row.payment} amount={money(row.total)} online={online} test={testPay} /><p className="quiet">You can also pay at the venue.</p></>}{row.paid === 'paid' ? <a className="text-link" href={`/invoice/${row.payment}`}>Paid. See the invoice</a> : <Form action={cancelBooking} submit="Give up my place" tone="plain small" className="buttons"><input type="hidden" name="event" value={row.id} /></Form>}</>
            : row.seats && row.taken >= row.seats ? <p><Tag>Full</Tag></p> : <Form action={bookEvent} submit="Book my place" className="buttons"><input type="hidden" name="event" value={row.id} /></Form>}
        </article>
      ))}</div> : <Card><Empty>No events are planned right now.</Empty></Card>}
      {past.length > 0 && <Card title="Events you booked before"><ul className="list">{past.map(row => <li key={row.id}><div className="who"><h3>{row.title}</h3><p>{longDay(row.held_on)}, {row.place}</p></div>{row.came && <Tag kind="attended">You were there</Tag>}</li>)}</ul></Card>}
    </>
  );
}
