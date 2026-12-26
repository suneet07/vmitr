import Applications from '@/components/app/Applications';
import { News, PageHead } from '@/components/app/Bits';
import CopyButton from '@/components/app/CopyButton';
import { siteUrl } from '@/lib/app/address';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Applications' };

export default async function AllApplications({ searchParams }) {
  const [{ show, done }, rows] = await Promise.all([searchParams, load('/admin/applications')]);
  return <><PageHead title="Applications"><CopyButton text={`${siteUrl}/apply`} label="Copy the application link" /></PageHead><News done={done} /><Applications rows={rows} base="/dashboard/admin/applications" show={show} many /></>;
}
