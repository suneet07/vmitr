import Link from 'next/link';
import { notFound } from 'next/navigation';
import { emailSummary } from '../../../../../actions/plan';
import { moveVisitor, reopenMeeting, saveMeeting } from '../../../../../actions/chapter';
import { AutoSave } from '@/components/app/Auto';
import { Card, Empty, Field, PageHead, Reach, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import Roster from '@/components/app/Roster';
import { holds, requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { longDay, moment, time, today, visitorStatus } from '@/lib/app/format';
import { isId } from '@/lib/app/forms';

export const metadata = { title: 'Weekly meeting' };

export default async function Meeting({ params }) {
  const { slug, id } = await params;
  const { me, chapter } = await requireLeader(slug);
  const [meeting] = isId(id) ? await sql`select m.*, s.name as submitter from meetings m left join members s on s.id = m.submitted_by where m.id = ${id} and m.chapter_id = ${chapter.id}` : [];
  if (!meeting) notFound();
  const locked = meeting.status !== 'planned';
  /* A closed meeting shows its own entries; an open one shows what submitting it would close */
  const week = on => (meeting.status === 'submitted' ? sql`meeting_id = ${id}` : sql`chapter_id = ${chapter.id} and meeting_id is null and ${sql(on)} <= ${meeting.held_on}`);
  const [members, guests, entries] = await Promise.all([
    locked
      ? sql`select m.id, m.name, k.name as category, a.mark, a.substitute_name from attendance a join members m on m.id = a.member_id left join categories k on k.id = m.category_id where a.meeting_id = ${id} order by m.name`
      : sql`select m.id, m.name, k.name as category, a.mark, a.substitute_name from members m left join categories k on k.id = m.category_id left join attendance a on a.member_id = m.id and a.meeting_id = ${id} where m.chapter_id = ${chapter.id} and m.status = 'active' order by m.name`,
    sql`select v.*, m.name as host from visitors v left join members m on m.id = v.invited_by where v.meeting_id = ${id} order by v.name`,
    sql`
      select x.*, m.name from (
        select giver_id as member_id, count(*)::int as referrals, 0 as business, 0 as meets from referrals where ${week('given_on')} group by giver_id
        union all select member_id, 0, count(*)::int, 0 from business where ${week('received_on')} group by member_id
        union all select member_id, 0, 0, count(*)::int from one_to_ones where ${week('met_on')} group by member_id
      ) x join members m on m.id = x.member_id`,
  ]);
  const byMember = Object.values(entries.reduce((all, row) => {
    const line = (all[row.member_id] ??= { id: row.member_id, name: row.name, referrals: 0, business: 0, meets: 0 });
    ['referrals', 'business', 'meets'].forEach(key => { line[key] += row[key]; });
    return all;
  }, {})).sort((a, b) => a.name.localeCompare(b.name));
  const runs = holds(me, 'meetings');
  const early = meeting.held_on > today();
  const hidden = <><input type="hidden" name="chapter" value={slug} /><input type="hidden" name="meeting" value={id} /></>;

  return (
    <>
      <PageHead title={longDay(meeting.held_on)}><Tag kind={meeting.status}>{{ planned: 'Open', submitted: 'Submitted and locked', holiday: 'Holiday' }[meeting.status]}</Tag>{meeting.status !== 'holiday' && <Link className="btn plain" href={`/dashboard/chapter/${slug}/meetings/${id}/present`}>Present the meeting</Link>}</PageHead>
      <p className="quiet" style={{ margin: '-12px 0 20px' }}>{time(meeting.start_time)}, {meeting.venue}{meeting.submitter && `. Submitted by ${meeting.submitter}, ${moment(meeting.submitted_at)}`}</p>

      <Card title="Visitors">
        {guests.length ? <ul className="list">{guests.map(guest => (
          <li key={guest.id}><div className="who"><h3>{guest.name}</h3><p>{[guest.company, guest.business_type, guest.host && `Invited by ${guest.host}`].filter(Boolean).join(' · ')}</p></div><Reach phone={guest.phone} name={guest.name} />
            {holds(me, 'visitors') ? <AutoSave action={moveVisitor} name="status" value={guest.status} options={visitorStatus} hidden={{ chapter: slug, id: guest.id }} label={`Stage of ${guest.name}`} /> : <Tag kind={guest.status}>{visitorStatus[guest.status]}</Tag>}
          </li>
        ))}</ul> : <Empty>No visitors are booked for this meeting.</Empty>}
      </Card>

      <Card title="Entries this week">
        {byMember.length ? <div className="table"><table><thead><tr><th>Member</th><th className="num">Referrals given</th><th className="num">Business entries</th><th className="num">One-to-ones</th></tr></thead><tbody>{byMember.map(row => <tr key={row.id}><td>{row.name}</td><td className="num">{row.referrals}</td><td className="num">{row.business}</td><td className="num">{row.meets}</td></tr>)}</tbody></table></div> : <Empty>No one has added an entry yet.</Empty>}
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
      {runs && meeting.status === 'submitted' && <Card title="Summary for members"><Form action={emailSummary} submit="Email the summary" tone="plain">{hidden}<p className="quiet wide">Attendance, referrals, one-to-ones, visitors and the next date. Each member gets it once.</p></Form></Card>}
      {locked && holds(me, 'head') && (
        <Card title={meeting.status === 'holiday' ? 'Not a holiday after all?' : 'Something wrong?'}><Form action={reopenMeeting} submit="Unlock this meeting" tone="plain">{hidden}<p className="quiet wide">Only the latest submitted meeting can be unlocked. It is noted in the activity log.</p></Form></Card>
      )}
    </>
  );
}
