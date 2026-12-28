import Link from 'next/link';
import { emailSummary } from '../../../../../actions/plan';
import { moveVisitor, reopenMeeting, saveMeeting } from '../../../../../actions/chapter';
import { AutoSave } from '@/components/app/Auto';
import { Card, Empty, Field, PageHead, Reach, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import Roster from '@/components/app/Roster';
import Table from '@/components/app/Table';
import { at, load } from '@/lib/app/api';
import { accessTo } from '@/lib/app/auth';
import { longDay, moment, time, today, visitorStatus } from '@/lib/app/format';

export const metadata = { title: 'Weekly meeting' };

export default async function Meeting({ params }) {
  const { slug, id } = await params;
  const [access, { meeting, members, guests, entries }] = await Promise.all([accessTo(slug), load(at`/chapters/${slug}/meetings/${id}`)]);
  const locked = meeting.status !== 'planned';
  const can = job => access.jobs.includes(job) && !access.view_only;
  const runs = access.jobs.includes('meetings');
  const early = meeting.held_on > today();
  const hidden = <><input type="hidden" name="chapter" value={slug} /><input type="hidden" name="meeting" value={id} /></>;

  return (
    <>
      <PageHead title={longDay(meeting.held_on)}><Tag kind={meeting.status}>{{ planned: early ? 'Planned' : 'Open', submitted: 'Submitted and locked', holiday: 'Holiday' }[meeting.status]}</Tag>{meeting.status !== 'holiday' && <Link className="btn plain" href={`/dashboard/chapter/${slug}/meetings/${id}/present`}>Present the meeting</Link>}</PageHead>
      <p className="quiet" style={{ margin: '-12px 0 20px' }}>{time(meeting.start_time)}, {meeting.venue}{meeting.submitter && `. Submitted by ${meeting.submitter}, ${moment(meeting.submitted_at)}`}</p>

      <Card title="Visitors">
        {guests.length ? <ul className="list">{guests.map(guest => (
          <li key={guest.id}><div className="who"><h3>{guest.name}</h3><p>{[guest.company, guest.business_type, guest.host && `Invited by ${guest.host}`].filter(Boolean).join(' · ')}</p></div><Reach phone={guest.phone} name={guest.name} />
            {can('visitors') ? <AutoSave action={moveVisitor} name="status" value={guest.status} options={visitorStatus} hidden={{ chapter: slug, id: guest.id }} label={`Stage of ${guest.name}`} /> : <Tag kind={guest.status}>{visitorStatus[guest.status]}</Tag>}
          </li>
        ))}</ul> : <Empty>No visitors are booked for this meeting.</Empty>}
      </Card>

      <Card title={early ? 'Entries so far' : 'Entries this week'}>
        {entries.length ? <Table><thead><tr><th>Member</th><th className="num">Referrals given</th><th className="num">Business entries</th><th className="num">One-to-ones</th></tr></thead><tbody>{entries.map(row => <tr key={row.id}><td>{row.name}</td><td className="num">{row.referrals}</td><td className="num">{row.business}</td><td className="num">{row.meets}</td></tr>)}</tbody></Table> : <Empty>No one has added an entry yet.</Empty>}
        {!locked && <p className="quiet" style={{ marginTop: 12 }}>Submitting the meeting closes these entries. Members can change them until then.</p>}
      </Card>

      {runs && meeting.status !== 'holiday' && (
        <Card title="Attendance">
          {early && <p className="ask" style={{ marginBottom: 16 }}>You can take attendance from the day of the meeting.</p>}
          <Form action={saveMeeting}>
            {hidden}
            {!early && <Roster key={meeting.status} members={members} locked={locked} />}
            <Field label="Notes from the meeting" wide><textarea name="notes" maxLength={4000} defaultValue={meeting.notes} disabled={locked} /></Field>
            {!locked && (
              <div className="buttons">
                {!early && <><button className="btn" name="step" value="submit">Submit and lock</button><button className="btn plain" name="step" value="draft">Save draft</button></>}
                <button className="btn plain" name="step" value="holiday">Mark as a holiday</button>
              </div>
            )}
          </Form>
        </Card>
      )}
      {can('meetings') && meeting.status === 'submitted' && <Card title="Summary for members"><Form action={emailSummary} submit="Email the summary" tone="plain">{hidden}<p className="quiet wide">Attendance, referrals, one-to-ones, visitors and the next date. Each member gets it once.</p></Form></Card>}
      {locked && can('head') && (
        <Card title={meeting.status === 'holiday' ? 'Not a holiday after all?' : 'Something wrong?'}><Form action={reopenMeeting} submit="Unlock this meeting" tone="plain">{hidden}<p className="quiet wide">Only the latest submitted meeting can be unlocked. It is noted in the activity log.</p></Form></Card>
      )}
    </>
  );
}
