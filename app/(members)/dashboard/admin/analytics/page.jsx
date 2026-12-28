import { Bars } from '@/components/app/Charts';
import { Card, Empty, PageHead } from '@/components/app/Bits';
import PrintButton from '@/components/app/PrintButton';
import { load } from '@/lib/app/api';
import { moment, monthYear, number, plural, rupees } from '@/lib/app/format';

export const metadata = { title: 'How Vmitr is doing' };

export default async function Analytics() {
  const { months, chapters, mood, comments, test_payments: tests } = await load('/admin/analytics');
  const share = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '–');
  return (
    <>
      <PageHead title="How Vmitr is doing"><PrintButton /></PageHead>
      <div className="grid">
        <Card className="w8" title="Chapters, last 12 months"><div className="table"><table><thead><tr><th>Chapter</th><th className="num">Members</th><th className="num">Members who stayed</th><th className="num">Visitors</th><th className="num">Visitors who joined</th></tr></thead><tbody>{chapters.map(row => <tr key={row.name}><td>{row.name}</td><td className="num">{number(row.members)}</td><td className="num">{share(row.still, row.before)}</td><td className="num">{number(row.visitors)}</td><td className="num">{share(row.joined, row.visitors)}</td></tr>)}</tbody></table></div></Card>
        <Card className="w4" title="Satisfaction">{mood.people ? <><p className="big">{mood.score}<small> of 5</small></p><p className="quiet">The latest answer from {plural(mood.people, 'member')}, last 12 months</p></> : <Empty>No answers yet. Members are asked after 90 days, then twice a year.</Empty>}</Card>
        <Card className="w6" title="Money received"><Bars rows={months.map(row => ({ label: monthYear(row.start), value: row.money, text: rupees(row.money) }))} />{tests > 0 && <p className="quiet" style={{ marginTop: 14 }}>{plural(tests, 'test payment')} not counted.</p>}</Card>
        <Card className="w6" title="Members who joined and left"><div className="table"><table><thead><tr><th>Month</th><th className="num">Joined</th><th className="num">Left</th></tr></thead><tbody>{months.map(row => <tr key={row.start}><td>{monthYear(row.start)}</td><td className="num">{row.joined}</td><td className="num">{row.left}</td></tr>)}</tbody></table></div></Card>
        <Card title="What members say">{comments.length ? <ul className="list">{comments.map(row => <li key={row.id}><div className="who"><p className="said">{row.comment}</p><small>{[row.name, row.chapter, moment(row.at)].filter(Boolean).join(' · ')}</small></div><strong>{row.score} of 5</strong></li>)}</ul> : <Empty>No comments yet.</Empty>}</Card>
      </div>
    </>
  );
}
