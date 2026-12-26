import { Bars } from '@/components/app/Charts';
import { Card, Empty, PageHead } from '@/components/app/Bits';
import PrintButton from '@/components/app/PrintButton';
import { requireAdmin } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { moment, monthYear, number, plural, rupees } from '@/lib/app/format';

export const metadata = { title: 'How Vmitr is doing' };

export default async function Analytics() {
  await requireAdmin();
  const [months, chapters, [mood], comments, [test]] = await Promise.all([
    sql`
      with m as (select generate_series(date_trunc('month', india_today()) - interval '11 months', date_trunc('month', india_today()), interval '1 month')::date as start)
      select start, (select count(*)::int from members where chapter_id is not null and joined_on >= start and joined_on < start + interval '1 month') as joined,
        (select count(*)::int from members where chapter_id is not null and left_on >= start and left_on < start + interval '1 month') as left,
        (select coalesce(sum(total), 0)::int from payments where status = 'paid' and method <> 'test' and paid_on >= start and paid_on < start + interval '1 month') as money
      from m order by start`,
    /* Kept: of the members a year ago, how many are still here */
    sql`
      select c.name, (select count(*)::int from members where chapter_id = c.id and status <> 'left') as members,
        (select count(*)::int from members where chapter_id = c.id and joined_on <= india_today() - 365 and (left_on is null or left_on > india_today() - 365)) as before,
        (select count(*)::int from members where chapter_id = c.id and joined_on <= india_today() - 365 and status <> 'left') as still,
        (select count(*)::int from visitors v join meetings w on w.id = v.meeting_id where v.chapter_id = c.id and v.status in ('attended', 'joined') and w.held_on > india_today() - 365) as visitors,
        (select count(*)::int from visitors v join meetings w on w.id = v.meeting_id where v.chapter_id = c.id and v.status = 'joined' and w.held_on > india_today() - 365) as joined
      from chapters c where c.active order by c.name`,
    sql`select round(avg(score), 1)::float as score, count(*)::int as people from (select distinct on (member_id) score from feedback where at > now() - interval '1 year' order by member_id, at desc) x`,
    sql`select f.*, m.name, c.name as chapter from feedback f join members m on m.id = f.member_id left join chapters c on c.id = m.chapter_id where f.comment <> '' order by f.at desc limit 30`,
    sql`select count(*)::int as count from payments where status = 'paid' and method = 'test'`,
  ]);
  const share = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '–');
  return (
    <>
      <PageHead title="How Vmitr is doing"><PrintButton /></PageHead>
      <div className="grid">
        <Card className="w8" title="Chapters, last 12 months"><div className="table"><table><thead><tr><th>Chapter</th><th className="num">Members</th><th className="num">Members who stayed</th><th className="num">Visitors</th><th className="num">Visitors who joined</th></tr></thead><tbody>{chapters.map(row => <tr key={row.name}><td>{row.name}</td><td className="num">{number(row.members)}</td><td className="num">{share(row.still, row.before)}</td><td className="num">{number(row.visitors)}</td><td className="num">{share(row.joined, row.visitors)}</td></tr>)}</tbody></table></div></Card>
        <Card className="w4" title="Satisfaction">{mood.people ? <><p className="big">{mood.score}<small> of 5</small></p><p className="quiet">The latest answer from {plural(mood.people, 'member')}, last 12 months</p></> : <Empty>No answers yet. Members are asked after 90 days, then twice a year.</Empty>}</Card>
        <Card className="w6" title="Money received"><Bars rows={months.map(row => ({ label: monthYear(row.start), value: row.money, text: rupees(row.money) }))} />{test.count > 0 && <p className="quiet" style={{ marginTop: 14 }}>{plural(test.count, 'test payment')} not counted.</p>}</Card>
        <Card className="w6" title="Members who joined and left"><div className="table"><table><thead><tr><th>Month</th><th className="num">Joined</th><th className="num">Left</th></tr></thead><tbody>{months.map(row => <tr key={row.start}><td>{monthYear(row.start)}</td><td className="num">{row.joined}</td><td className="num">{row.left}</td></tr>)}</tbody></table></div></Card>
        <Card title="What members say">{comments.length ? <ul className="list">{comments.map(row => <li key={row.id}><div className="who"><p className="said">{row.comment}</p><small>{[row.name, row.chapter, moment(row.at)].filter(Boolean).join(' · ')}</small></div><strong>{row.score} of 5</strong></li>)}</ul> : <Empty>No comments yet.</Empty>}</Card>
      </div>
    </>
  );
}
