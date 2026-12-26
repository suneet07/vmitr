import { PageHead } from '@/components/app/Bits';
import Tiles from '@/components/app/Tiles';
import { requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { morePages } from '@/lib/app/pages';

export const metadata = { title: 'More' };

export default async function More() {
  const me = await requireChapterMember();
  const [count] = await sql`select
    (select count(*) from messages where to_id = ${me.id} and read_at is null)::int as messages,
    (select count(*) from connections where asked = ${me.id} and not accepted)::int as connections,
    (select count(*) from testimonials t join members m on m.id = t.to_id where t.from_id = ${me.id} and t.text = '' and m.status = 'active')::int as testimonials,
    (select count(*) from group_members where member_id = ${me.id} and state = 'invited')::int as groups,
    (select count(*) from payments where member_id = ${me.id} and status = 'due')::int as membership,
    (select count(*) from events where held_on >= india_today() and not cancelled and (chapter_id is null or chapter_id = ${me.chapter_id}))::int as events`;
  return (
    <>
      <PageHead title="More" />
      <Tiles items={morePages.own.map(([to, title, about]) => [`/dashboard${to}`, title, to === '/events' && !count.events ? 'Nothing is planned right now' : about, to === '/events' ? 0 : count[to.slice(1)]])} />
    </>
  );
}
