import { Card, PageHead } from '@/components/app/Bits';
import MemberForm from '@/components/app/MemberForm';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Add a member' };

export default async function NewMember() {
  const options = await load('/admin/members/options');
  return <div className="narrow"><PageHead title="Add a member" /><Card><MemberForm options={options} /></Card></div>;
}
