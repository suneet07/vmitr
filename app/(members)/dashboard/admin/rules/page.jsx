import { saveAgenda, savePoints } from '../../../actions/rules';
import Agenda from '@/components/app/Agenda';
import { Card, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { requireAdmin } from '@/lib/app/auth';
import { scoreParts } from '@/lib/app/score';
import { settings } from '@/lib/app/settings';

export const metadata = { title: 'Score and agenda' };

export default async function Rules() {
  await requireAdmin();
  const { points, agenda } = await settings();
  return (
    <>
      <PageHead title="Score and agenda" />
      <Card title="Participation score">
        <p className="quiet" style={{ marginBottom: 14 }}>A member can reach 100 points. The target is for six months; newer members get a smaller one.</p>
        <Form action={savePoints} submit="Save the score">
          <div className="table wide"><table><thead><tr><th>Part</th><th>Points</th><th>Target for all points</th></tr></thead><tbody>{Object.entries(scoreParts).map(([key, part]) => (
            <tr key={key}><td>{part.label}</td><td><input name={`worth-${key}`} type="number" min={0} max={100} required defaultValue={points[key][0]} aria-label={`Points for ${part.label}`} /></td><td><input name={`full-${key}`} type="number" min={1} max={500} required defaultValue={points[key][1]} aria-label={`Target for ${part.label}, in ${part.unit}`} /> <small>{part.unit}</small></td></tr>
          ))}</tbody></table></div>
        </Form>
      </Card>
      <Card title="Meeting agenda"><p className="quiet" style={{ marginBottom: 14 }}>The meeting presenter shows these parts in order, with a timer for each.</p><Form action={saveAgenda} submit="Save the agenda"><Agenda items={agenda} /></Form></Card>
    </>
  );
}
