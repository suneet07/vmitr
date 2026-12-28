import { Card, PageHead } from '@/components/app/Bits';
import { Papers } from '@/components/app/Library';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Library' };

export default async function Library() {
  return <><PageHead title="Library" /><Card><Papers rows={await load('/library')} /></Card></>;
}
