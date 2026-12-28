import { nameSubstitute } from '../../actions/member';
import { answerSpeaking, tickMentoring } from '../../actions/network';
import { Card, Empty, Field, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import Table from '@/components/app/Table';
import { load } from '@/lib/app/api';
import { requireChapterMember } from '@/lib/app/auth';
import { day, longDay, marks, time } from '@/lib/app/format';

export const metadata = { title: 'Meetings' };

export default async function Meetings() {
  const [me, { coming, past, talks, pairs, weeks }] = await Promise.all([requireChapterMember(), load('/meetings')]);
  return (
    <>
      <PageHead title="Meetings" />
      {talks.map(talk => (
        <Card key={talk.meeting_id} title={`You are the speaker on ${longDay(talk.held_on)}`} action={talk.status !== 'asked' && <Tag kind={talk.status === 'confirmed' ? 'won' : 'late'}>{talk.status === 'confirmed' ? 'Confirmed' : 'You cannot come'}</Tag>}>
          <Form action={answerSpeaking}><input type="hidden" name="meeting" value={talk.meeting_id} /><Field label="Your topic" wide><input name="topic" maxLength={150} defaultValue={talk.topic} /></Field><div className="buttons"><button className="btn" name="status" value="confirmed">{talk.status === 'confirmed' ? 'Save the topic' : 'I will speak'}</button><button className="btn plain" name="status" value="declined">I can’t that day</button></div></Form>
        </Card>
      ))}
      {pairs.map(pair => (
        <Card key={pair.id} title={pair.mentee_id === me.id ? `First eight weeks, with ${pair.mentor}` : `You are the mentor of ${pair.mentee}`}>
          <Form action={tickMentoring} submit="Save"><input type="hidden" name="id" value={pair.id} />{weeks.map((week, index) => <label className="tick wide" key={week}><input type="checkbox" name="week" value={index + 1} defaultChecked={pair.done.includes(index + 1)} /><span>Week {index + 1}: {week}</span></label>)}</Form>
        </Card>
      ))}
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
        {past.length ? <Table><thead><tr><th>Date</th><th>You were</th></tr></thead><tbody>{past.map(item => <tr key={item.id}><td>{day(item.held_on)}</td><td>{item.mark ? <Tag kind={item.mark === 'late' ? 'late' : ''}>{marks[item.mark]}</Tag> : <span className="quiet">Not a member yet</span>}</td></tr>)}</tbody></Table> : <Empty>Your attendance appears here after the first submitted meeting.</Empty>}
      </Card>
    </>
  );
}
