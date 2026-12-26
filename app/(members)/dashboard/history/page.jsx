import { Card, PageHead } from '@/components/app/Bits';
import PrintButton from '@/components/app/PrintButton';
import Score from '@/components/app/Score';
import Sheet from '@/components/app/Sheet';
import { Bars } from '@/components/app/Charts';
import { requireChapterMember } from '@/lib/app/auth';
import { goalsFor } from '@/lib/app/goals';
import { day, goalKinds, number } from '@/lib/app/format';
import { weekByWeek } from '@/lib/app/history';
import { scores } from '@/lib/app/score';

export const metadata = { title: 'My activity' };

export default async function History() {
  const me = await requireChapterMember();
  const [report, [score], goals] = await Promise.all([weekByWeek(me.id, 26), scores({ member: me.id }), goalsFor(me.chapter_id, me.id)]);
  return (
    <>
      <PageHead title="My activity"><PrintButton /><a className="btn" href="/dashboard/history/download">Download for Excel</a></PageHead>
      <div className="grid">
        <Card className="w6" title="Participation score, last 6 months"><Score row={score} /></Card>
        <Card className="w6" title="Goals">{goals.length ? <Bars rows={goals.map(goal => ({ label: `${goalKinds[goal.kind]}, ${goal.member_id ? 'you' : 'whole chapter'}, by ${day(goal.to_on)}`, value: Math.min(100, (goal.done / goal.target) * 100), text: `${number(goal.done)} of ${number(goal.target)}`, of: 100 }))} /> : <p className="quiet">Your chapter has not set any goals yet.</p>}</Card>
        <Card title="Week by week, last 6 months"><Sheet {...report} total /></Card>
      </div>
    </>
  );
}
