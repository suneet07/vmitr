import { startMentoring, stopMentoring } from '../../../../actions/plan';
import { Card, Empty, Field, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day } from '@/lib/app/format';
import { weeks } from '@/lib/app/mentoring';

export const metadata = { title: 'Mentoring' };

export default async function Mentoring({ params }) {
  const { slug } = await params;
  const { chapter } = await requireLeader(slug, 'joining');
  const [rows, people] = await Promise.all([
    sql`select g.*, a.name as mentee, b.name as mentor, least(8, 1 + (india_today() - g.started_on) / 7) as week from mentoring g join members a on a.id = g.mentee_id join members b on b.id = g.mentor_id where g.chapter_id = ${chapter.id} and a.status = 'active' order by g.started_on desc`,
    sql`select m.id, m.name, m.joined_on > india_today() - 120 as fresh, exists (select from mentoring where mentee_id = m.id) as paired from members m where m.chapter_id = ${chapter.id} and m.status = 'active' order by m.joined_on desc, m.name`,
  ]);
  const hidden = <input type="hidden" name="chapter" value={slug} />;
  return (
    <>
      <PageHead title="Mentoring" />
      <Card title="Give a new member a mentor"><Form action={startMentoring} submit="Start the eight weeks" clear>{hidden}
        <Field label="New member"><select name="mentee" required defaultValue=""><option value="">Choose</option>{people.filter(row => !row.paired).map(row => <option key={row.id} value={row.id}>{row.name}{row.fresh ? ' (new)' : ''}</option>)}</select></Field>
        <Field label="Mentor"><select name="mentor" required defaultValue=""><option value="">Choose</option>{people.filter(row => !row.fresh).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></Field>
      </Form></Card>
      <Card title="Mentoring now">{rows.length ? <ul className="list">{rows.map(row => <li key={row.id}><div className="who"><h3>{row.mentee}, with {row.mentor}</h3><p>Started {day(row.started_on)}, week {row.week}</p></div><Tag kind={row.done.length === 8 ? 'won' : row.done.length < row.week - 1 ? 'late' : ''}>{row.done.length} of 8 weeks done</Tag><Form action={stopMentoring} className="buttons" submit="End" tone="plain small" quiet>{hidden}<input type="hidden" name="id" value={row.id} /></Form></li>)}</ul> : <Empty>No one has a mentor yet.</Empty>}</Card>
      <Card title="The eight weeks"><ol className="numbered">{weeks.map(week => <li key={week}>{week}</li>)}</ol></Card>
    </>
  );
}
