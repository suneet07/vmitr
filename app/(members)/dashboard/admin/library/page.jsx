import { Card, PageHead } from '@/components/app/Bits';
import { AddPaper, Papers } from '@/components/app/Library';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Library for all of Vmitr' };

export default async function AdminLibrary() {
  const { rows } = await load('/admin/library');
  return <><PageHead title="Library" /><Card title="For all of Vmitr"><Papers rows={rows} editing /></Card><AddPaper /></>;
}
