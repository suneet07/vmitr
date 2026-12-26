import Applications from '@/components/app/Applications';
import { PageHead } from '@/components/app/Bits';
import CopyButton from '@/components/app/CopyButton';
import { requireLeader } from '@/lib/app/auth';
import { applicationList } from '@/lib/app/joining';
import { siteUrl } from '@/lib/app/people';

export const metadata = { title: 'Applications' };

export default async function ChapterApplications({ params, searchParams }) {
  const { slug } = await params;
  const { chapter } = await requireLeader(slug, 'joining');
  return <><PageHead title="Applications"><CopyButton text={`${siteUrl()}/apply/${slug}`} label="Copy the application link" /></PageHead><Applications rows={await applicationList(chapter.id)} base={`/dashboard/chapter/${slug}/applications`} show={(await searchParams).show} /></>;
}
