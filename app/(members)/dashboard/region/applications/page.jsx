import Applications from '@/components/app/Applications';
import { PageHead } from '@/components/app/Bits';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Applications' };

export default async function RegionApplications({ searchParams }) {
  const [{ show }, rows] = await Promise.all([searchParams, load('/oversight/applications')]);
  return <><PageHead title="Applications" /><Applications rows={rows} base="/dashboard/region/applications" show={show} many /></>;
}
