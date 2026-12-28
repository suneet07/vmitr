import { Card, PageHead } from '@/components/app/Bits';
import CopyButton from '@/components/app/CopyButton';
import Qr from '@/components/app/Qr';
import Tiles from '@/components/app/Tiles';
import { siteUrl } from '@/lib/app/address';
import { at, load } from '@/lib/app/api';
import { holds, requireMember } from '@/lib/app/auth';
import { morePages } from '@/lib/app/pages';

export const metadata = { title: 'More for the chapter' };

export default async function ChapterMore({ params }) {
  const { slug } = await params;
  const [me, { new_applications: waiting }] = await Promise.all([requireMember(), load(at`/chapters/${slug}`)]);
  const base = `/dashboard/chapter/${slug}`;
  const links = [['Visit a meeting', `${siteUrl}/visit/${slug}`], ['Apply to join', `${siteUrl}/apply/${slug}`], ['The chapter’s page', `${siteUrl}/chapters/${slug}`]];
  return (
    <>
      <PageHead title="More" />
      <Tiles items={morePages.chapter.filter(([, , , job]) => !job || holds(me, job)).map(([to, title, about]) => [base + to, title, about, to === '/applications' ? waiting : 0])} />
      <Card title="Codes to print or share" className="codes"><div className="people">{links.map(([title, href]) => <div key={href}><h3>{title}</h3><Qr text={href} label={`QR code: ${title}`} /><CopyButton text={href} label="Copy the link" /></div>)}</div></Card>
    </>
  );
}
