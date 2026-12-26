import { requireLeader } from '@/lib/app/auth';
import { excel } from '@/lib/app/excel';
import { isDate } from '@/lib/app/forms';
import { reports } from '@/lib/app/reports';

export async function GET(request, { params }) {
  const { slug } = await params;
  const { chapter } = await requireLeader(slug, 'meetings');
  const query = request.nextUrl.searchParams;
  const kind = query.get('report');
  const [from, to] = [query.get('from'), query.get('to')];
  if (!Object.hasOwn(reports, kind ?? '') || !isDate(from) || !isDate(to)) return new Response('That report was not found.', { status: 404 });
  const { columns, rows } = await reports[kind].run(chapter.id, { from, to });
  return excel(`${slug}-${kind}-${from}-to-${to}`, columns, rows);
}
