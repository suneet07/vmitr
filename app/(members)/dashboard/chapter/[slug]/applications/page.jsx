import Applications from '@/components/app/Applications';
import { PageHead } from '@/components/app/Bits';
import CopyButton from '@/components/app/CopyButton';
import { siteUrl } from '@/lib/app/address';
import { at, load } from '@/lib/app/api';

export const metadata = { title: 'Applications' };

export default async function ChapterApplications({ params, searchParams }) {
  const { slug } = await params;
  const { rows } = await load(at`/chapters/${slug}/applications`);
  return <><PageHead title="Applications"><CopyButton text={`${siteUrl}/apply/${slug}`} label="Copy the application link" /></PageHead><Applications rows={rows} base={`/dashboard/chapter/${slug}/applications`} show={(await searchParams).show} /></>;
}
