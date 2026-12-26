'use client';

import { useState } from 'react';
import { marks } from '@/lib/app/format';

/* One line per member. Choosing "Substitute" asks for the substitute's name. */
export default function Roster({ members, locked }) {
  const [chosen, setChosen] = useState(() => Object.fromEntries(members.map(member => [member.id, member.mark ?? ''])));
  const left = members.filter(member => !chosen[member.id]).length;
  return (
    <div className="wide">
      {!locked && (
        <p className="buttons" style={{ marginBottom: 16 }}>
          <button type="button" className="btn plain small" onClick={() => setChosen(now => Object.fromEntries(Object.entries(now).map(([id, mark]) => [id, mark || 'present'])))}>Mark the rest present</button>
          <span className="quiet">{left ? `${left} left to mark` : 'Everyone is marked'}</span>
        </p>
      )}
      <ul className="list roster">
        {members.map(member => (
          <li key={member.id}>
            <div className="who"><h3>{member.name}</h3><p>{member.category}</p></div>
            {chosen[member.id] === 'substitute' && <input type="text" name={`substitute-${member.id}`} defaultValue={member.substitute_name} placeholder="Substitute’s name" aria-label={`Substitute for ${member.name}`} disabled={locked} maxLength={100} />}
            <div className="choices" role="radiogroup" aria-label={`Attendance of ${member.name}`}>
              {Object.entries(marks).map(([key, label]) => <label key={key}><input type="radio" name={`mark-${member.id}`} value={key} checked={chosen[member.id] === key} disabled={locked} onChange={() => setChosen(now => ({ ...now, [member.id]: key }))} />{label}</label>)}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
