import Link from 'next/link';
import { healthNames, plural, stageNames } from '@/lib/app/format';
import { Card, Empty, PageHead, Tag } from './Bits';
import { Bars } from './Charts';

const show = part => (part.label.includes('%') ? `${part.value}%` : part.value);

/* How healthy each chapter is, the one that needs the most help first */
export default function Health({ chapters }) {
  return (
    <>
      <PageHead title="Chapter health" />
      <p className="quiet" style={{ marginBottom: 16 }}>Each score is out of 100, from the chapter’s own entries. A part with nothing to measure yet is left out.</p>
      {chapters.length ? <div className="people">{chapters.toSorted((a, b) => a.health.score - b.health.score).map(({ id, slug, name, region, stage, health }) => (
        <section className="card" key={id}>
          <header><h2><Link href={`/dashboard/chapter/${slug}`}>{name}</Link></h2><Tag kind={health.level}>{healthNames[health.level]}</Tag></header>
          <p className="big">{health.score}</p>
          <p className="quiet" style={{ marginBottom: 14 }}>{[region, stage !== 'running' && stageNames[stage]].filter(Boolean).join(' · ') || 'Out of 100'}</p>
          <Bars rows={health.parts.map(part => ({ label: part.label.replace(', %', ''), value: (part.got / part.worth) * 100, of: 100, text: show(part) }))} />
          {health.next && <p className="ask" style={{ marginTop: 14 }}>{health.next.advice}</p>}
        </section>
      ))}</div> : <Card><Empty>No chapters yet.</Empty></Card>}
    </>
  );
}

/* What is waiting in a chapter, in words */
export const waitingIn = ({ late_meetings: meetings, applications, late_renewals: renewals }) => [
  meetings && `${plural(meetings, 'meeting')} not submitted`, applications && `${plural(applications, 'application')} to decide`, renewals && plural(renewals, 'late renewal'),
].filter(Boolean).join(', ');
