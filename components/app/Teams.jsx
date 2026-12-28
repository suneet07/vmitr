import Link from 'next/link';
import { jobNames, plural } from '@/lib/app/format';
import { Card, Empty, PageHead, Reach, Tag } from './Bits';
import Table from './Table';

/* Everyone who holds a job, in several chapters */
export default function Teams({ chapters, change }) {
  const vacant = chapters.reduce((sum, chapter) => sum + chapter.jobs.filter(row => !row.people.length).length, 0);
  return (
    <>
      <PageHead title="Chapter teams"><span className="quiet">{plural(vacant, 'vacant job')}</span></PageHead>
      {chapters.length ? chapters.map(({ slug, name, jobs }) => (
        <Card key={slug} className="even" title={name} action={<Link href={`/dashboard/chapter/${slug}/team`}>{change ? 'Change the team' : 'Open the team'}</Link>}>
          <Table><thead><tr><th>Job</th><th>Who</th><th>Training</th><th /></tr></thead><tbody>{jobs.flatMap(({ job, people }) => (people.length
            ? people.map(person => <tr key={job + person.id}><td>{jobNames[job]}</td><td>{person.name}</td><td><Trained person={person} /></td><td><Reach phone={person.phone} name={person.name} /></td></tr>)
            : [<tr key={job}><td>{jobNames[job]}</td><td><Tag kind="waiting">Vacant</Tag></td><td>–</td><td /></tr>]))}</tbody></Table>
        </Card>
      )) : <Card><Empty>No chapters yet.</Empty></Card>}
    </>
  );
}

export const Trained = ({ person }) => (person.courses === 0 ? '–' : person.finished === person.courses ? 'Finished' : `${person.finished} of ${person.courses} finished`);
