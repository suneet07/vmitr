import 'server-only';
import writeExcelFile from 'write-excel-file/node';

/* Sends a table as an Excel file. A column is [title, type], where type is 'text' or 'number'. */
export async function excel(name, columns, rows) {
  const sheet = [
    columns.map(([title]) => ({ value: title, fontWeight: 'bold' })),
    ...rows.map(row => row.map((value, index) => (columns[index][1] === 'number' ? { type: Number, value: Number(value ?? 0) } : { type: String, value: value ? String(value) : undefined }))),
  ];
  const file = await writeExcelFile(sheet, { columns: columns.map(([title], index) => ({ width: Math.min(45, Math.max(title.length, ...rows.map(row => String(row[index] ?? '').length)) + 3) })) }).toBuffer();
  return new Response(file, { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="vmitr-${name}.xlsx"`, 'Cache-Control': 'no-store' } });
}
