import { saveAgenda, savePoints, saveRenewals } from '../../../actions/rules';
import Agenda from '@/components/app/Agenda';
import { Card, PageHead } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import Table from '@/components/app/Table';
import { load } from '@/lib/app/api';

export const metadata = { title: 'Rules' };

export default async function Rules() {
  const { points, agenda, score_parts: parts, renewal_needs_answer: needed } = await load('/admin/settings');
  return (
    <>
      <PageHead title="Rules" />
      <Card title="Participation score">
        <p className="quiet" style={{ marginBottom: 14 }}>A member can reach 100 points; a part with 0 points is not counted. The target is for six months; newer members get a smaller one.</p>
        <Form action={savePoints} submit="Save the score">
          <Table stack className="wide"><thead><tr><th>Part</th><th>Points</th><th>Target for all points</th></tr></thead><tbody>{Object.entries(parts).map(([key, part]) => (
            <tr key={key}><td>{part.label}</td><td><input name={`worth-${key}`} type="number" min={0} max={100} required defaultValue={points[key][0]} aria-label={`Points for ${part.label}`} /></td><td><input name={`full-${key}`} type="number" min={1} max={500} required defaultValue={points[key][1]} aria-label={`Target for ${part.label}, in ${part.unit}`} /> <small>{part.unit}</small></td></tr>
          ))}</tbody></Table>
        </Form>
      </Card>
      <Card title="Meeting agenda"><p className="quiet" style={{ marginBottom: 14 }}>The meeting presenter shows these parts in order, with a timer for each.</p><Form action={saveAgenda} submit="Save the agenda"><Agenda items={agenda} /></Form></Card>
      <Card title="Renewals"><Form action={saveRenewals} submit="Save"><label className="tick wide"><input type="checkbox" name="renewal_needs_answer" value="yes" defaultChecked={needed} /><span>The chapter says yes before a member can renew<br /><small>Without this, a member can renew unless the chapter asked to talk first.</small></span></label></Form></Card>
    </>
  );
}
