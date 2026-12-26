import { PageHead } from '@/components/app/Bits';
import Tiles from '@/components/app/Tiles';
import { requireAdmin } from '@/lib/app/auth';
import { mailReady } from '@/lib/app/mail';

export const metadata = { title: 'More for admins' };

export default async function AdminMore() {
  await requireAdmin();
  return (
    <>
      <PageHead title="More" />
      <Tiles items={[
        ['/dashboard/admin/analytics', 'How Vmitr is doing', 'Members who stay, visitors who join, money and satisfaction'],
        ['/dashboard/admin/events', 'Events', 'Plan them, see who booked and who came'],
        ['/dashboard/admin/courses', 'Training courses', 'Lessons for members and leaders'],
        ['/dashboard/admin/news', 'News', 'For every chapter'],
        ['/dashboard/admin/email', 'Email members', 'Choose people and write to them'],
        ['/dashboard/admin/wording', 'Automatic emails', 'Change their words, or turn one off'],
        ['/dashboard/admin/emails', 'Email log', mailReady ? 'Everything that was sent' : 'Test mode: emails are written here, not sent'],
        ['/dashboard/admin/fees', 'Fees and GST', 'Prices and the details on invoices'],
        ['/dashboard/admin/rules', 'Score and agenda', 'How points work, and the parts of a meeting'],
        ['/dashboard/admin/categories', 'Business categories', 'And which ones belong together'],
        ['/dashboard/admin/activity', 'Who changed what', 'A record of every important change'],
      ]} />
    </>
  );
}
