import { number } from '@/lib/app/format';

/* A plain table from columns of [title, 'text' or 'number'] */
export default function Sheet({ columns, rows, total }) {
  const sum = index => rows.reduce((all, row) => all + Number(row[index]), 0);
  return (
    <div className="table"><table>
      <thead><tr>{columns.map(([title, type]) => <th key={title} className={type === 'number' ? 'num' : undefined}>{title}</th>)}</tr></thead>
      <tbody>
        {rows.map((row, index) => <tr key={index}>{row.map((value, column) => <td key={column} className={columns[column][1] === 'number' ? 'num' : undefined}>{columns[column][1] === 'number' ? number(value) : value}</td>)}</tr>)}
        {total && <tr>{columns.map(([title, type], index) => <td key={title} className={type === 'number' ? 'num' : undefined}><strong>{index ? type === 'number' && number(sum(index)) : 'Total'}</strong></td>)}</tr>}
      </tbody>
    </table></div>
  );
}
