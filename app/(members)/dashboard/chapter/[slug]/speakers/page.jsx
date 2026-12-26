import { saveSpeaker } from '../../../../actions/plan';
import { Card, Empty, Field, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, longDay } from '@/lib/app/format';
import { planMeetings } from '@/lib/app/meetings';

export const metadata = { title: 'Speakers' };
const answers = { asked: ['waiting', 'Waiting for an answer'], confirmed: ['won', 'Confirmed'], declined: ['late', 'Cannot come'] };

export default async function Speakers({ params }) {
  const { slug } = await params;
  const { chapter } = await requireLeader(slug, 'growth');
  await planMeetings(chapter.id);
  const [meetings, people] = await Promise.all([
    sql`select m.id, m.held_on, s.member_id, s.topic, s.status from meetings m left join speakers s on s.meeting_id = m.id where m.chapter_id = ${chapter.id} and m.status = 'planned' and m.held_on >= india_today() order by m.held_on`,
    sql`select p.id, p.name, (select max(m.held_on) from speakers s join meetings m on m.id = s.meeting_id where s.member_id = p.id and m.status = 'submitted') as last from members p where p.chapter_id = ${chapter.id} and p.status = 'active' order by last nulls first, p.name`,
  ]);
  return (
    <>
      <PageHead title="Speakers" />
      <p className="quiet" style={{ marginBottom: 16 }}>The list starts with members who have not spoken yet, or not for the longest time. They get an email and answer in their dashboard.</p>
      {meetings.length ? meetings.map(row => (
        <Card key={row.id} title={longDay(row.held_on)} action={row.member_id && <Tag kind={answers[row.status][0]}>{answers[row.status][1]}</Tag>}>
          <Form key={row.member_id} action={saveSpeaker} submit="Save" tone="plain">
            <input type="hidden" name="chapter" value={slug} /><input type="hidden" name="meeting" value={row.id} />
            <Field label="Speaker"><select name="member" defaultValue={row.member_id ?? ''}><option value="">No one yet</option>{people.map(person => <option key={person.id} value={person.id}>{person.name}{person.last ? ` (last on ${day(person.last)})` : ''}</option>)}</select></Field>
            <Field label="Topic (optional)"><input name="topic" maxLength={150} defaultValue={row.topic ?? ''} /></Field>
          </Form>
        </Card>
      )) : <Card><Empty>No meetings are planned.</Empty></Card>}
    </>
  );
}
