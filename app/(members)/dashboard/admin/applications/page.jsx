import Applications from '@/components/app/Applications';
import { News, PageHead } from '@/components/app/Bits';
import CopyButton from '@/components/app/CopyButton';
import { requireAdmin } from '@/lib/app/auth';
import { applicationList } from '@/lib/app/joining';
import { siteUrl } from '@/lib/app/people';

export const metadata = { title: 'Applications' };

export default async function AllApplications({ searchParams }) {
  await requireAdmin();
  const { show, done } = await searchParams;
  return <><PageHead title="Applications"><CopyButton text={`${siteUrl()}/apply`} label="Copy the application link" /></PageHead><News done={done} /><Applications rows={await applicationList()} base="/dashboard/admin/applications" show={show} many /></>;
}
