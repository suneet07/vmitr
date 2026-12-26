import { Card, Empty, Field, PageHead, Tabs } from '@/components/app/Bits';
import PrintButton from '@/components/app/PrintButton';
import { requireLeader } from '@/lib/app/auth';
import { day, number } from '@/lib/app/format';
import { isDate } from '@/lib/app/forms';
import { reports } from '@/lib/app/reports';
import { readPeriod } from '@/lib/app/stats';

export const metadata = { title: 'Reports' };

export default async function Reports({ params, searchParams }) {
  const { slug } = await params;
  const { chapter } = await requireLeader(slug, 'meetings');
  const query = await searchParams;
  const kind = query.report in reports ? query.report : 'attendance';
  const usual = readPeriod('half');
  const range = { from: isDate(query.from) ? query.from : usual.from, to: isDate(query.to) ? query.to : usual.to };
  const report = reports[kind];
  const { columns, rows } = await report.run(chapter.id, range);
  const dates = `from=${range.from}&to=${range.to}`;
  const base = `/dashboard/chapter/${slug}/reports`;
  return (
    <>
      <PageHead title="Reports">{rows.length > 0 && <><PrintButton /><a className="btn" href={`${base}/download?report=${kind}&${dates}`}>Download for Excel</a></>}</PageHead>
      <Tabs items={Object.entries(reports).map(([key, { title }]) => ({ href: `${base}?report=${key}&${dates}`, label: title, on: key === kind }))} />
      <Card title={`${report.title}, ${chapter.name}${report.undated ? '' : `, ${day(range.from)} to ${day(range.to)}`}`}>
        {!report.undated && (
          <form className="filters" style={{ marginBottom: 20 }}>
            <input type="hidden" name="report" value={kind} />
            <Field label="From"><input type="date" name="from" defaultValue={range.from} /></Field><Field label="To"><input type="date" name="to" defaultValue={range.to} /></Field>
            <button className="btn plain">Show</button>
          </form>
        )}
        {rows.length ? (
          <div className="table"><table>
            <thead><tr>{columns.map(([title, type]) => <th key={title} className={type === 'number' ? 'num' : undefined}>{title}</th>)}</tr></thead>
            <tbody>{rows.map((row, index) => <tr key={index}>{row.map((value, column) => <td key={column} className={columns[column][1] === 'number' ? 'num' : undefined}>{columns[column][1] === 'number' ? number(value) : value}</td>)}</tr>)}</tbody>
          </table></div>
        ) : <Empty>{report.note ? 'There is not enough to show for these dates.' : 'Nothing was recorded for these dates.'}</Empty>}
        {report.note && <p className="quiet" style={{ marginTop: 14 }}>{report.note}</p>}
      </Card>
    </>
  );
}
