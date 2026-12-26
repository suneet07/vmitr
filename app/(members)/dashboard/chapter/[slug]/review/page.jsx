import Link from 'next/link';
import { saveReview } from '../../../../actions/plan';
import { Card, Field, PageHead, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import PrintButton from '@/components/app/PrintButton';
import { requireLeader } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { addDays, monthYear, number, today } from '@/lib/app/format';
import { isDate } from '@/lib/app/forms';
import { reviewNumbers, reviewRows } from '@/lib/app/review';

export const metadata = { title: 'Monthly review' };

export default async function Review({ params, searchParams }) {
  const { slug } = await params;
  const { chapter } = await requireLeader(slug, 'head');
  const { month: asked } = await searchParams;
  const now = `${today().slice(0, 8)}01`;
  const last = `${addDays(now, -1).slice(0, 8)}01`;
  const month = isDate(asked) && asked.endsWith('-01') && asked <= now ? asked : last;
  const earlier = `${addDays(month, -1).slice(0, 8)}01`;
  const later = `${addDays(month, 32).slice(0, 8)}01`;
  const saved = await sql`select * from reviews where chapter_id = ${chapter.id} and month in (${month}, ${earlier})`;
  const review = saved.find(row => row.month === month);
  const numbers = row => saved.find(item => item.month === row)?.numbers ?? reviewNumbers(chapter.id, row);
  const [here, before] = await Promise.all([numbers(month), numbers(earlier)]);
  const closed = Boolean(review?.closed_at);
  const show = value => (value === null || value === undefined ? '–' : number(value));
  const link = value => `/dashboard/chapter/${slug}/review?month=${value}`;
  return (
    <>
      <PageHead title={monthYear(month)}><Link className="btn plain" href={link(earlier)}>Earlier</Link>{later <= now && <Link className="btn plain" href={link(later)}>Later</Link>}<PrintButton /></PageHead>
      <div className="grid">
        <Card className="w6" title={`${chapter.name} in numbers`} action={closed && <Tag kind="won">Closed</Tag>}><div className="table"><table><thead><tr><th /><th className="num">{monthYear(month).split(' ')[0]}</th><th className="num">{monthYear(earlier).split(' ')[0]}</th></tr></thead><tbody>{Object.entries(reviewRows).map(([key, label]) => <tr key={key}><td>{label}</td><td className="num"><strong>{show(here[key])}</strong></td><td className="num">{show(before[key])}</td></tr>)}</tbody></table></div><p className="quiet" style={{ marginTop: 12 }}>Business is shown once three members have reported some, to keep amounts private.</p></Card>
        <Card className="w6" title="What we think"><Form key={`${month}${closed}`} action={saveReview} className="stack"><input type="hidden" name="chapter" value={slug} /><input type="hidden" name="month" value={month} />
          {[['went_well', 'What went well?'], ['to_improve', 'What should get better?'], ['next_steps', 'What will we do next month, and who does it?']].map(([key, label]) => closed ? <div key={key}><h3>{label}</h3><p className="said">{review[key] || '–'}</p></div> : <Field key={key} label={label}><textarea name={key} maxLength={2000} defaultValue={review?.[key]} /></Field>)}
          <div className="buttons no-print">{closed ? <button className="btn plain" name="step" value="open">Open again</button> : <><button className="btn plain" name="step" value="save">Save</button>{month < now && <button className="btn" name="step" value="close">Close this month</button>}</>}</div>
        </Form></Card>
      </div>
    </>
  );
}
