import { PageHead } from '@/components/app/Bits';
import Tiles from '@/components/app/Tiles';
import { load } from '@/lib/app/api';
import { morePages } from '@/lib/app/pages';

export const metadata = { title: 'More for admins' };

export default async function AdminMore() {
  const { ready } = await load('/admin/emails');
  return (
    <>
      <PageHead title="More" />
      <Tiles items={morePages.admin.map(([to, title, about]) => [`/dashboard/admin${to}`, title, to === '/emails' && !ready ? 'Test mode: emails are written here, not sent' : about])} />
    </>
  );
}
