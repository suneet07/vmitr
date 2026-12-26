import { Card, Empty, Field, PageHead, Tabs } from '@/components/app/Bits';
import PrintButton from '@/components/app/PrintButton';
import Sheet from '@/components/app/Sheet';
import { at, load } from '@/lib/app/api';
import { day } from '@/lib/app/format';

export const metadata = { title: 'Reports' };

export default async function Reports({ params, searchParams }) {
  const { slug } = await params;
  const { chapter, kinds, kind, range, title, note, undated, columns, rows } = await load(at`/chapters/${slug}/reports`, await searchParams);
  const dates = `from=${range.from}&to=${range.to}`;
  const base = `/dashboard/chapter/${slug}/reports`;
  return (
    <>
      <PageHead title="Reports">{rows.length > 0 && <><PrintButton /><a className="btn" href={`${base}/download?report=${kind}&${dates}`}>Download for Excel</a></>}</PageHead>
      <Tabs items={kinds.map(report => ({ href: `${base}?report=${report.key}&${dates}`, label: report.title, on: report.key === kind }))} />
      <Card title={`${title}, ${chapter.name}${undated ? '' : `, ${day(range.from)} to ${day(range.to)}`}`}>
        {!undated && (
          <form className="filters" style={{ marginBottom: 20 }}>
            <input type="hidden" name="report" value={kind} />
            <Field label="From"><input type="date" name="from" defaultValue={range.from} /></Field><Field label="To"><input type="date" name="to" defaultValue={range.to} /></Field>
            <button className="btn plain">Show</button>
          </form>
        )}
        {rows.length ? (
          <Sheet columns={columns} rows={rows} />
        ) : <Empty>{note ? 'There is not enough to show for these dates.' : 'Nothing was recorded for these dates.'}</Empty>}
        {note && <p className="quiet" style={{ marginTop: 14 }}>{note}</p>}
      </Card>
    </>
  );
}
