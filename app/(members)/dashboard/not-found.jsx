import { Empty, PageHead } from '@/components/app/Bits';

export default function NotFound() {
  return <><PageHead title="We could not find that page" /><Empty href="/dashboard" label="Go to your home page">It may have moved, or it belongs to someone else.</Empty></>;
}
