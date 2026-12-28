import { LookOnly } from '@/components/app/ViewOnly';
import { find, at } from '@/lib/app/api';

/* Someone without access gets the "not found" page from the page itself */
export default async function ChapterLayout({ children, params }) {
  const found = await find(at`/chapters/${(await params).slug}`);
  if (!found?.access.view_only) return children;
  return <LookOnly><p className="ask no-print" style={{ marginBottom: 18 }}>You advise {found.chapter.name}. You can look, and its own leaders make the changes.</p>{children}</LookOnly>;
}
