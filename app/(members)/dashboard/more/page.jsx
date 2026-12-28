import { PageHead } from '@/components/app/Bits';
import Tiles from '@/components/app/Tiles';
import { load } from '@/lib/app/api';
import { morePages, phoneMore } from '@/lib/app/pages';

export const metadata = { title: 'More' };

export default async function More() {
  const count = await load('/me/counts');
  return (
    <>
      <PageHead title="More" />
      <Tiles items={[...phoneMore, ...morePages.own].map(([to, title, about]) => [`/dashboard${to}`, title, to === '/events' && !count.events ? 'Nothing is planned right now' : about, to === '/events' ? 0 : count[to.slice(1)]])} />
    </>
  );
}
