import Link from 'next/link';
import { notFound } from 'next/navigation';
import { bookVisit } from '../../actions/visit';
import { Field } from '@/components/app/Bits';
import Door from '@/components/app/Door';
import Form from '@/components/app/Form';
import { connected, sql } from '@/lib/app/db';
import { longDay, time } from '@/lib/app/format';
import { planMeetings } from '@/lib/app/meetings';

export const metadata = { title: 'Visit a meeting' };

/* Public: anyone with the link can book a visit */
export default async function Visit({ params, searchParams }) {
  const { slug } = await params;
  const { by, invite } = await searchParams;
  const [chapter] = connected ? await sql`select * from chapters where slug = ${slug} and active` : [];
  if (!chapter) notFound();
  await planMeetings(chapter.id);
  const meetings = await sql`select id, held_on, start_time from meetings where chapter_id = ${chapter.id} and status = 'planned' and held_on >= india_today() order by held_on limit 5`;
  return (
    <Door title={`Visit Vmitr ${chapter.name}`}>
      <p className="quiet">Meet local business owners over one meeting. {chapter.map_link ? <a className="text-link" href={chapter.map_link} target="_blank" rel="noopener">{chapter.venue}</a> : chapter.venue}</p>
      {meetings.length ? (
        <Form action={bookVisit} submit="Book my visit" clear>
          <input type="hidden" name="chapter" value={slug} />
          <input type="hidden" name="by" value={typeof by === 'string' ? by : ''} />
          <input type="hidden" name="invite" value={typeof invite === 'string' ? invite : ''} />
          <label className="trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
          <Field label="Which meeting?"><select name="meeting" required>{meetings.map(item => <option key={item.id} value={item.id}>{longDay(item.held_on)}, {time(item.start_time)}</option>)}</select></Field>
          <Field label="Your name"><input name="name" autoComplete="name" required maxLength={100} /></Field>
          <Field label="Business name"><input name="company" autoComplete="organization" required maxLength={200} /></Field>
          <Field label="What does your business do?"><input name="business_type" required maxLength={100} /></Field>
          <Field label="Phone number"><input name="phone" type="tel" inputMode="tel" autoComplete="tel" required /></Field>
          <Field label="Email address (optional)"><input name="email" type="email" autoComplete="email" /></Field>
          <label className="tick"><input type="checkbox" name="consent" value="yes" required /><span>I have read the <Link className="text-link" href="/privacy" target="_blank">privacy notice</Link> and agree that Vmitr may contact me about this visit.</span></label>
        </Form>
      ) : <p style={{ marginTop: 18 }}>No meetings are open right now. Please check again soon.</p>}
    </Door>
  );
}
