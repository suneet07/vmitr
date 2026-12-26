import { Card, PageHead } from '@/components/app/Bits';
import MemberForm from '@/components/app/MemberForm';
import { requireAdmin } from '@/lib/app/auth';

export const metadata = { title: 'Add a member' };

export default async function NewMember() {
  await requireAdmin();
  return <div className="narrow"><PageHead title="Add a member" /><Card><MemberForm /></Card></div>;
}
