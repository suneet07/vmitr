import { Card, PageHead } from '@/components/app/Bits';
import CopyButton from '@/components/app/CopyButton';
import Qr from '@/components/app/Qr';
import Tiles from '@/components/app/Tiles';
import { holds, requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { siteUrl } from '@/lib/app/people';

export const metadata = { title: 'More for the chapter' };

export default async function ChapterMore({ params }) {
  const { slug } = await params;
  const { me, chapter } = await requireLeader(slug);
  const base = `/dashboard/chapter/${slug}`;
  const [{ waiting }] = await sql`select count(*)::int as waiting from applications where chapter_id = ${chapter.id} and status = 'new'`;
  const can = job => holds(me, job);
  const links = [['Visit a meeting', `${siteUrl()}/visit/${slug}`], ['Apply to join', `${siteUrl()}/apply/${slug}`], ['The chapter’s page', `${siteUrl()}/chapters/${slug}`]];
  return (
    <>
      <PageHead title="More" />
      <Tiles items={[
        can('joining') && [`${base}/applications`, 'Applications', 'People who want to join', waiting],
        can('joining') && [`${base}/mentoring`, 'Mentoring', 'Eight weeks of help for new members'],
        can('growth') && [`${base}/goals`, 'Goals', 'For the chapter and each member'],
        can('growth') && [`${base}/speakers`, 'Speakers', 'Who speaks at the coming meetings'],
        can('growth') && [`${base}/open`, 'Open categories', 'Businesses the chapter is missing'],
        [`${base}/scores`, 'Participation scores', 'How everyone is taking part'],
        can('head') && [`${base}/review`, 'Monthly review', 'Numbers, and what to do next'],
        can('page') && [`${base}/page`, 'Public page and news', 'What people see before they visit'],
      ]} />
      <Card title="Codes to print or share" className="codes"><div className="people">{links.map(([title, href]) => <div key={href}><h3>{title}</h3><Qr text={href} label={`QR code: ${title}`} /><CopyButton text={href} label="Copy the link" /></div>)}</div></Card>
    </>
  );
}
