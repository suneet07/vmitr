import { changeJob } from '../../../../actions/care';
import { Card, Field, PageHead, Reach, Tag } from '@/components/app/Bits';
import Form from '@/components/app/Form';
import { Trained } from '@/components/app/Teams';
import { at, load } from '@/lib/app/api';
import { accessTo } from '@/lib/app/auth';
import { jobNames } from '@/lib/app/format';

export const metadata = { title: 'Team' };

export default async function Team({ params }) {
  const { slug } = await params;
  const [access, { jobs, people }] = await Promise.all([accessTo(slug), load(at`/chapters/${slug}/team`)]);
  return (
    <>
      <PageHead title="Team" />
      {!access.above && <p className="quiet" style={{ marginBottom: 16 }}>The regional manager or Vmitr gives out these jobs.</p>}
      <Card><ul className="list">{jobs.map(({ job, work, people: holders }) => (
        <li key={job}>
          <div className="who"><h3>{jobNames[job]}</h3><p>{work[0].toUpperCase() + work.slice(1)}</p></div>
          <div className="holders">{holders.length ? holders.map(person => (
            <div key={person.id}><span>{person.name}<br /><small>Training: <Trained person={person} /></small></span><Reach phone={person.phone} name={person.name} />
              {access.above && <Form action={changeJob} className="buttons" submit="Remove" confirm="Yes, remove" tone="plain small" quiet><input type="hidden" name="chapter" value={slug} /><input type="hidden" name="job" value={job} /><input type="hidden" name="member" value={person.id} /><input type="hidden" name="step" value="remove" /></Form>}</div>
          )) : <Tag kind="waiting">Vacant</Tag>}</div>
        </li>
      ))}</ul></Card>
      {access.above && <Card title="Give a job"><Form action={changeJob} submit="Give the job" clear><input type="hidden" name="chapter" value={slug} />
        <Field label="Job"><select name="job" required>{jobs.map(({ job }) => <option key={job} value={job}>{jobNames[job]}</option>)}</select></Field>
        <Field label="Member"><select name="member" required><option value="">Choose</option>{people.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select></Field>
      </Form></Card>}
    </>
  );
}
