'use client';

import { useState } from 'react';

const kinds = { text: 'Words', visitors: 'List of visitors', members: 'Every member in turn', speaker: 'Speaker', numbers: 'Chapter results', news: 'News', learning: 'Learning topic' };

/* The parts of a meeting, which can be added, moved and removed */
export default function Agenda({ items }) {
  const [parts, setParts] = useState(() => items.map((item, key) => ({ ...item, key })));
  const move = (index, by) => setParts(now => {
    const next = [...now];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    return next;
  });
  return (
    <div className="wide">
      <ol className="list agenda">{parts.map((part, index) => (
        <li key={part.key}>
          <input name="title" defaultValue={part.title} required maxLength={100} aria-label="Title" />
          <select className="status" name="kind" defaultValue={part.kind} aria-label="What it shows">{Object.entries(kinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
          <label className="minutes"><input name="minutes" type="number" min={0.5} max={120} step={0.5} required defaultValue={part.minutes} /> min</label>
          <input name="text" defaultValue={part.text} maxLength={600} placeholder="Words to show" aria-label="Words to show" />
          <span className="buttons">
            <button type="button" className="btn plain small" disabled={!index} onClick={() => move(index, -1)} aria-label={`Move ${part.title} up`}>↑</button>
            <button type="button" className="btn plain small" disabled={index === parts.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${part.title} down`}>↓</button>
            <button type="button" className="btn plain small" onClick={() => setParts(now => now.filter(item => item !== part))} aria-label={`Remove ${part.title}`}>✕</button>
          </span>
        </li>
      ))}</ol>
      <p style={{ marginTop: 14 }}><button type="button" className="btn plain small" onClick={() => setParts(now => [...now, { key: Date.now(), kind: 'text', title: '', minutes: 5, text: '' }])}>Add a part</button></p>
    </div>
  );
}
