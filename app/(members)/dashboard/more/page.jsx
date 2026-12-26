import { PageHead } from '@/components/app/Bits';
import Tiles from '@/components/app/Tiles';
import { requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';

export const metadata = { title: 'More' };

export default async function More() {
  const me = await requireChapterMember();
  const [count] = await sql`select
    (select count(*) from messages where to_id = ${me.id} and read_at is null)::int as messages,
    (select count(*) from connections where asked = ${me.id} and not accepted)::int as connections,
    (select count(*) from testimonials t join members m on m.id = t.to_id where t.from_id = ${me.id} and t.text = '' and m.status = 'active')::int as testimonials,
    (select count(*) from group_members where member_id = ${me.id} and state = 'invited')::int as groups,
    (select count(*) from payments where member_id = ${me.id} and status = 'due')::int as payments,
    (select count(*) from events where held_on >= india_today() and not cancelled and (chapter_id is null or chapter_id = ${me.chapter_id}))::int as events`;
  return (
    <>
      <PageHead title="More" />
      <Tiles items={[
        ['/dashboard/messages', 'Messages', 'Write to any member privately', count.messages],
        ['/dashboard/connections', 'Connections', 'Members of other chapters', count.connections],
        ['/dashboard/groups', 'Groups', 'Talk about a shared interest', count.groups],
        ['/dashboard/testimonials', 'Testimonials', 'Write one, or ask for one', count.testimonials],
        ['/dashboard/events', 'Events', count.events ? 'See what is coming and book a place' : 'Nothing is planned right now'],
        ['/dashboard/learning', 'Learning', 'Hours you spent learning'],
        ['/dashboard/training', 'Training', 'Short courses from Vmitr'],
        ['/dashboard/history', 'My activity', 'Your score, goals and weekly numbers'],
        ['/dashboard/helper', 'Helper', 'What to do next, from your own numbers'],
        ['/dashboard/card', 'My contact card', 'A page and QR code to share'],
        ['/dashboard/membership', 'Membership', 'Renewal, payments and invoices', count.payments],
        ['/dashboard/news', 'News', 'From your chapter and Vmitr'],
        ['/dashboard/feedback', 'Feedback', 'Tell Vmitr how it is going'],
      ]} />
    </>
  );
}
