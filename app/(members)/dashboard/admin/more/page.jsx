import { PageHead } from '@/components/app/Bits';
import Tiles from '@/components/app/Tiles';
import { requireAdmin } from '@/lib/app/auth';
import { mailReady } from '@/lib/app/mail';
import { morePages } from '@/lib/app/pages';

export const metadata = { title: 'More for admins' };

export default async function AdminMore() {
  await requireAdmin();
  return (
    <>
      <PageHead title="More" />
      <Tiles items={morePages.admin.map(([to, title, about]) => [`/dashboard/admin${to}`, title, to === '/emails' && !mailReady ? 'Test mode: emails are written here, not sent' : about])} />
    </>
  );
}
