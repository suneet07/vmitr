import { bookEvent, cancelBooking } from '../../actions/network';
import { Card, Empty, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import Pay from '@/components/app/Pay';
import { load } from '@/lib/app/api';
import { longDay, money, plural, time } from '@/lib/app/format';

export const metadata = { title: 'Events' };

export default async function Events() {
  const { coming, past, online, test } = await load('/events');
  return (
    <>
      <PageHead title="Events" />
      {coming.length ? <div className="people">{coming.map(row => (
        <article className="card" key={row.id}>
          <div><h2>{row.title}</h2><p className="quiet">{longDay(row.held_on)}, {time(row.start_time)}<br />{row.place}</p></div>
          {row.about && <p style={{ whiteSpace: 'pre-line' }}>{row.about}</p>}
          <p className="quiet">{[row.chapter ? `${row.chapter} chapter` : 'All of Vmitr', row.cost, row.seats && `${plural(Math.max(0, row.seats - row.taken), 'place')} left`, row.learning_hours > 0 && `${plural(row.learning_hours, 'learning hour')}`].filter(Boolean).join(' · ')}</p>
          {row.booking ? <><p><Tag kind="won">You have a place</Tag></p>{row.paid === 'due' && <><Pay id={row.payment} amount={money(row.total)} online={online} test={test} /><p className="quiet">You can also pay at the venue.</p></>}{row.paid === 'paid' ? <a className="text-link" href={`/invoice/${row.payment}`}>Paid. See the invoice</a> : <Form action={cancelBooking} submit="Give up my place" tone="plain small" className="buttons"><input type="hidden" name="event" value={row.id} /></Form>}</>
            : row.seats && row.taken >= row.seats ? <p><Tag>Full</Tag></p> : <Form action={bookEvent} submit="Book my place" className="buttons"><input type="hidden" name="event" value={row.id} /></Form>}
        </article>
      ))}</div> : <Card><Empty>No events are planned right now.</Empty></Card>}
      {past.length > 0 && <Card title="Events you booked before"><ul className="list">{past.map(row => <li key={row.id}><div className="who"><h3>{row.title}</h3><p>{longDay(row.held_on)}, {row.place}</p></div>{row.came && <Tag kind="attended">You were there</Tag>}</li>)}</ul></Card>}
    </>
  );
}
