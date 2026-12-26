import writeExcelFile from 'write-excel-file/node';
import { requireLeader } from '@/lib/app/auth';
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
  const sheet = [
    columns.map(([title]) => ({ value: title, fontWeight: 'bold' })),
    ...rows.map(row => row.map((value, index) => (columns[index][1] === 'number' ? { type: Number, value } : { type: String, value: value || undefined }))),
  ];
  const file = await writeExcelFile(sheet, { columns: columns.map(([title], index) => ({ width: Math.min(45, Math.max(title.length, ...rows.map(row => String(row[index]).length)) + 3) })) }).toBuffer();
  return new Response(file, { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="vmitr-${slug}-${kind}-${from}-to-${to}.xlsx"`, 'Cache-Control': 'no-store' } });
}
