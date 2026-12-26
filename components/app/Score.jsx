import { number } from '@/lib/app/format';
import { bestStep } from '@/lib/app/score';

/* The participation score, part by part, and what would raise it most */
export default function Score({ row }) {
  const next = bestStep(row);
  return (
    <>
      <p className="big">{row.score}<small> of 100</small></p>
      <dl className="bars score">{row.parts.map(part => <div key={part.key}><dt>{part.label}</dt><dd>{part.key === 'attendance' ? `${part.value}% of meetings` : `${number(part.value)} of ${number(part.target)} ${part.unit}`}, {part.got} of {part.worth} points</dd><i><b style={{ width: `${part.worth ? (part.got / part.worth) * 100 : 0}%` }} /></i></div>)}</dl>
      {next.got < next.worth && <p className="quiet" style={{ marginTop: 16 }}>Most to gain: {next.label.toLowerCase()}.</p>}
    </>
  );
}
