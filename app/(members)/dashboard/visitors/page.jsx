import { inviteVisitor } from '../../actions/member';
import { Card, Empty, Field, PageHead, Tag } from '@/components/app/Bits';
import CopyButton from '@/components/app/CopyButton';
import Form from '@/components/app/Form';
import { requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, longDay, visitorStatus, whatsappTo } from '@/lib/app/format';
import { planMeetings } from '@/lib/app/meetings';
import { siteUrl } from '@/lib/app/people';

export const metadata = { title: 'Visitors' };

export default async function Visitors() {
  const me = await requireChapterMember();
  await planMeetings(me.chapter_id);
  const [meetings, rows] = await Promise.all([
    sql`select id, held_on from meetings where chapter_id = ${me.chapter_id} and status = 'planned' and held_on >= india_today() order by held_on`,
    sql`select v.id, v.name, v.company, v.status, m.held_on from visitors v join meetings m on m.id = v.meeting_id where v.invited_by = ${me.id} order by m.held_on desc, v.name limit 200`,
  ]);
  const href = `${siteUrl()}/visit/${me.chapter_slug}?by=${me.invite_code}`;
  return (
    <>
      <PageHead title="Visitors" />
      <div className="grid">
        <Card className="w7" title="Invite someone">
          <Form action={inviteVisitor} submit="Add and get the invitation" clear>
            <Field label="Name"><input name="name" required maxLength={100} /></Field>
            <Field label="Business"><input name="company" maxLength={200} /></Field>
            <Field label="Phone number"><input name="phone" type="tel" inputMode="tel" required /></Field>
            <Field label="Email address"><input name="email" type="email" /></Field>
            <Field label="Meeting" wide><select name="meeting" required>{meetings.map(item => <option key={item.id} value={item.id}>{longDay(item.held_on)}</option>)}</select></Field>
          </Form>
        </Card>
        <Card className="w5" title="Your own link">
          <p className="quiet" style={{ marginBottom: 14 }}>Share it in a group or status. Everyone who books through it counts as your visitor.</p>
          <div className="share"><a className="btn whatsapp" href={whatsappTo('', `Visit our Vmitr business meeting and meet other business owners: ${href}`)} target="_blank" rel="noopener">Share on WhatsApp</a><CopyButton text={href} label="Copy the link" /></div>
        </Card>
        <Card title="People you invited">
          {rows.length ? <ul className="list">{rows.map(row => <li key={row.id}><div className="who"><h3>{row.name}</h3><p>{[row.company, day(row.held_on)].filter(Boolean).join(' · ')}</p></div><Tag kind={row.status}>{visitorStatus[row.status]}</Tag></li>)}</ul> : <Empty>No one yet. You will see here who confirmed and who came.</Empty>}
        </Card>
      </div>
    </>
  );
}
