import writeExcelFile from 'write-excel-file/node';

/* Sends a table as an Excel file. A column is [title, type], where type is 'text' or 'number'. */
export async function sendExcel(res, name, { columns, rows }) {
  const cell = (value, type) => (type === 'number'
    ? { type: Number, value: Number(value ?? 0) }
    : { type: String, value: value ? String(value) : undefined });
  const widest = index => Math.max(columns[index][0].length, ...rows.map(row => String(row[index] ?? '').length));
  const sheet = [
    columns.map(([title]) => ({ value: title, fontWeight: 'bold' })),
    ...rows.map(row => row.map((value, index) => cell(value, columns[index][1]))),
  ];
  const file = await writeExcelFile(sheet, { columns: columns.map((_, index) => ({ width: Math.min(45, widest(index) + 3) })) }).toBuffer();
  res.set({
    'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition': `attachment; filename="vmitr-${name}.xlsx"`,
    'Cache-Control': 'no-store',
  });
  res.send(file);
}
