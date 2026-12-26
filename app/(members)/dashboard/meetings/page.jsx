import { nameSubstitute } from '../../actions/member';
import { Card, Empty, Field, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, longDay, marks, time } from '@/lib/app/format';
import { planMeetings } from '@/lib/app/meetings';

export const metadata = { title: 'Meetings' };

export default async function Meetings() {
  const me = await requireChapterMember();
  await planMeetings(me.chapter_id);
  const list = past => sql`
    select m.*, a.mark, a.substitute_name, c.map_link from meetings m join chapters c on c.id = m.chapter_id left join attendance a on a.meeting_id = m.id and a.member_id = ${me.id}
    where m.chapter_id = ${me.chapter_id} and ${past ? sql`m.status = 'submitted'` : sql`m.held_on >= india_today() and m.status <> 'submitted'`}
    order by m.held_on ${past ? sql`desc` : sql``} limit ${past ? 26 : 5}`;
  const [coming, past] = await Promise.all([list(false), list(true)]);
  return (
    <>
      <PageHead title="Meetings" />
      <Card title={`Coming up at ${me.chapter}`}>
        {coming.length ? <ul className="list">{coming.map(item => (
          <li key={item.id}>
            <div className="who"><h3>{longDay(item.held_on)}</h3><p>{time(item.start_time)}, {item.map_link ? <a className="text-link" href={item.map_link} target="_blank" rel="noopener">{item.venue}</a> : item.venue}</p></div>
            {item.status === 'holiday' ? <Tag>Holiday</Tag> : item.mark === 'substitute' ? (
              <Form action={nameSubstitute} className="buttons" submit="Remove" tone="plain small" quiet><Tag>{item.substitute_name} attends for you</Tag><input type="hidden" name="meeting" value={item.id} /><input type="hidden" name="remove" value="yes" /></Form>
            ) : (
              <details><summary className="text-link">Can’t come? Send a substitute</summary>
                <Form action={nameSubstitute} submit="Save" quiet><input type="hidden" name="meeting" value={item.id} /><Field label="Their name"><input name="name" required maxLength={100} /></Field><Field label="Phone number"><input name="phone" type="tel" inputMode="tel" required /></Field></Form>
              </details>
            )}
          </li>
        ))}</ul> : <Empty>No meetings are planned.</Empty>}
      </Card>
      <Card title="Your attendance">
        {past.length ? <div className="table"><table><thead><tr><th>Date</th><th>You were</th></tr></thead><tbody>{past.map(item => <tr key={item.id}><td>{day(item.held_on)}</td><td>{item.mark ? <Tag kind={item.mark === 'late' ? 'late' : ''}>{marks[item.mark]}</Tag> : <span className="quiet">Not a member yet</span>}</td></tr>)}</tbody></table></div> : <Empty>Your attendance appears here after the first submitted meeting.</Empty>}
      </Card>
    </>
  );
}
