import { answerRenewal } from '../../../../actions/care';
import { Card, Empty, Field, PageHead, Reach, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { at, load } from '@/lib/app/api';
import { day, plural } from '@/lib/app/format';

export const metadata = { title: 'Renewals' };

export default async function Renewals({ params }) {
  const { slug } = await params;
  const { rows, needed } = await load(at`/chapters/${slug}/renewals`);
  return (
    <>
      <PageHead title="Renewals" />
      <p className="quiet" style={{ marginBottom: 16 }}>{needed ? 'A member can renew once you have said yes.' : 'Members can renew unless you ask to talk first.'} The list covers the next 90 days and anyone who is late.</p>
      <Card>{rows.length ? <ul className="list">{rows.map(row => (
        <li key={row.id}>
          <div className="who"><h3>{row.name}</h3><p>{row.days < 0 ? `Late by ${plural(-row.days, 'day')}` : `Due in ${plural(row.days, 'day')}`}, {day(row.renews_on)}</p><p>Score {row.score} of 100 · Absent {plural(row.absences, 'time')} in 12 months</p>{row.note && <p>Note: {row.note}</p>}</div>
          <Tag kind={{ yes: 'won', no: 'waiting' }[row.answer]}>{{ yes: 'Can renew', no: 'Talk first' }[row.answer] ?? 'Not answered'}</Tag>
          <Reach phone={row.phone} name={row.name} />
          <details><summary className="text-link">{row.answer ? 'Change the answer' : 'Answer'}</summary>
            <Form action={answerRenewal} quiet><input type="hidden" name="chapter" value={slug} /><input type="hidden" name="member" value={row.id} />
              <Field label="Note for the leaders" hint="The member does not see it. Needed when you want to talk first." wide><input name="note" maxLength={500} defaultValue={row.note ?? ''} /></Field>
              <div className="buttons"><button className="btn small" name="answer" value="yes">Can renew</button><button className="btn plain small" name="answer" value="no">Talk first</button></div>
            </Form>
          </details>
        </li>
      ))}</ul> : <Empty>No renewals in the next 90 days.</Empty>}</Card>
    </>
  );
}
