'use client';

import { useState } from 'react';

/* Filters the list of people; everyone shown is ticked until you untick them */
export default function EmailPicker({ people, chapters, jobs }) {
  const [filter, setFilter] = useState({ chapter: '', job: '', status: 'active', renewal: '' });
  const [off, setOff] = useState(() => new Set());
  const shown = people.filter(person => (!filter.chapter || person.chapter_id === filter.chapter) && (!filter.job || (filter.job === 'any' ? person.jobs.length > 0 : person.jobs.includes(filter.job))) && (!filter.status || person.status === filter.status) && (!filter.renewal || (person.days !== null && (filter.renewal === 'late' ? person.days < 0 : person.days >= 0 && person.days <= 30))));
  const ticked = shown.filter(person => !off.has(person.id));
  const pick = (key, label, options) => <label className="field"><span>{label}</span><select value={filter[key]} onChange={event => setFilter({ ...filter, [key]: event.target.value })}>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>;
  return (
    <fieldset>
      <legend>To: {ticked.length} of {shown.length}</legend>
      <div className="form narrowed">
        {pick('chapter', 'Chapter', [['', 'All chapters'], ...chapters.map(row => [row.id, row.name])])}
        {pick('job', 'Job', [['', 'Everyone'], ['any', 'All chapter leaders'], ...Object.entries(jobs)])}
        {pick('status', 'Status', [['active', 'Active'], ['suspended', 'Suspended'], ['', 'Both']])}
        {pick('renewal', 'Renewal', [['', 'Any'], ['soon', 'Due within 30 days'], ['late', 'Late']])}
      </div>
      <p className="buttons" style={{ margin: '14px 0' }}><button type="button" className="btn plain small" onClick={() => setOff(new Set())}>Tick all</button><button type="button" className="btn plain small" onClick={() => setOff(new Set(people.map(person => person.id)))}>Untick all</button></p>
      <div className="picker">{shown.map(person => <label className="tick" key={person.id}><input type="checkbox" name="to" value={person.id} checked={!off.has(person.id)} onChange={() => setOff(now => { const next = new Set(now); if (!next.delete(person.id)) next.add(person.id); return next; })} /><span>{person.name}<br /><small>{person.chapter ?? 'No chapter'}</small></span></label>)}</div>
      {!shown.length && <p className="quiet">No one matches.</p>}
    </fieldset>
  );
}
