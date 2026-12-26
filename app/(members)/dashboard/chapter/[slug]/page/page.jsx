import { saveAbout } from '../../../../actions/plan';
import { Card, Field, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import NewsEditor from '@/components/app/NewsEditor';
import { requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';

export const metadata = { title: 'Public page and news' };

export default async function EditPage({ params }) {
  const { slug } = await params;
  const { chapter } = await requireLeader(slug, 'page');
  return (
    <>
      <PageHead title="Public page and news"><a className="btn plain" href={`/chapters/${slug}`} target="_blank">See the public page</a></PageHead>
      <Card title="About the chapter"><Form action={saveAbout} submit="Save"><input type="hidden" name="chapter" value={slug} /><Field label="Words for people who have not visited yet" hint="The day, time and venue are added by themselves. Members appear once they make their contact card public." wide><textarea name="about" maxLength={3000} defaultValue={chapter.about} /></Field></Form></Card>
      <NewsEditor slug={slug} rows={await sql`select * from news where chapter_id = ${chapter.id} order by published_on desc, title limit 100`} />
    </>
  );
}
