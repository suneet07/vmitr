'use client';

import { useState } from 'react';
import { readSheet } from 'read-excel-file/browser';
import { importMembers } from '@/app/(members)/actions/admin';
import { Field } from './Bits';
import Table from './Table';

const columns = { name: 'Name', company: 'Business name', email: 'Email', phone: 'Phone', category: 'Category', renews_on: 'Renewal date' };
const known = { name: /name$|^member/, company: /business|company|firm/, email: /e-?mail/, phone: /phone|mobile|whatsapp|contact/, category: /categor|profession|type/, renews_on: /renew|expir|valid/ };

/* Excel gives real dates; typed ones may be 31/03/2027 or 31-03-2027 */
const tidy = value => {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const text = String(value ?? '').trim();
  const typed = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  return typed ? `${typed[3]}-${typed[2].padStart(2, '0')}-${typed[1].padStart(2, '0')}` : text;
};

/* Finds the columns by their headings, in any order */
function toRows(table) {
  const headings = (table[0] ?? []).map(cell => String(cell ?? '').trim().toLowerCase());
  const place = {};
  for (const key of ['company', 'email', 'phone', 'category', 'renews_on', 'name']) {
    const index = headings.findIndex((heading, at) => known[key].test(heading) && !Object.values(place).includes(at));
    if (index >= 0) place[key] = index;
  }
  const missing = ['name', 'email', 'phone', 'category'].filter(key => !(key in place)).map(key => columns[key]);
  if (missing.length) return { error: `The first row needs headings. Not found: ${missing.join(', ')}.` };
  const rows = table.slice(1).filter(row => row.some(cell => String(cell ?? '').trim())).map(row => Object.fromEntries(Object.entries(place).map(([key, index]) => [key, tidy(row[index])])));
  return rows.length ? { rows } : { error: 'There are no members under the headings.' };
}

export default function Import({ chapters }) {
  const [chapter, setChapter] = useState(chapters[0]?.id ?? '');
  const [text, setText] = useState('');
  const [rows, setRows] = useState(null);
  const [state, setState] = useState({});
  const [busy, setBusy] = useState(false);

  const ask = async (list, save) => {
    setBusy(true);
    try {
      setState(await importMembers(chapter, list, save));
    } catch {
      setState({ error: 'Something went wrong. No one was added. Please try again.' });
    }
    setBusy(false);
  };
  const check = async table => {
    const found = toRows(table);
    setRows(found.rows ?? null);
    if (found.error) setState({ error: found.error });
    else await ask(found.rows, false);
  };
  const file = async event => {
    const chosen = event.target.files[0];
    event.target.value = '';
    if (!chosen) return;
    try {
      await check(await readSheet(chosen));
    } catch {
      setState({ error: 'That file could not be read. Please save it as .xlsx, or copy the cells and paste them below.' });
    }
  };
  const wrong = state.rows?.filter(row => row.problems.length).length;

  if (state.saved) return <p className="right" role="status">{state.saved} members added. Open each one to send their sign-in link.</p>;
  return (
    <div className="form">
      <Field label="Chapter"><select value={chapter} onChange={event => { setChapter(event.target.value); setState({}); }}>{chapters.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <Field label="Excel file"><input type="file" accept=".xlsx" onChange={file} disabled={busy} /></Field>
      <Field label="Or copy the cells in Excel and paste them here" hint={`Headings: ${Object.values(columns).join(', ')}. The renewal date can be left out.`} wide><textarea value={text} onChange={event => setText(event.target.value)} /></Field>
      <button className="btn plain" type="button" disabled={busy || !text.trim()} onClick={() => check(text.trim().split(/\r?\n/).map(line => line.split('\t')))}>Check the list</button>
      {state.error && <p className="wrong" role="alert">{state.error}</p>}
      {state.rows && (
        <div className="wide">
          <p className={wrong ? 'wrong' : 'right'} role="status">{wrong ? `${wrong} of ${state.rows.length} rows need fixing. Fix them, then choose the file or paste the cells again. No one has been added.` : `All ${state.rows.length} rows are ready.`}{state.newCategories.length > 0 && ` New categories will be created: ${state.newCategories.join(', ')}.`}</p>
          <Table style={{ marginTop: 14 }}><thead><tr>{Object.values(columns).map(title => <th key={title}>{title}</th>)}<th>Check</th></tr></thead>
            <tbody>{state.rows.map((row, index) => <tr key={index}>{Object.keys(columns).map(key => <td key={key}>{row[key]}</td>)}<td>{row.problems.length ? <span className="wrong">{row.problems.join(', ')}</span> : 'Ready'}</td></tr>)}</tbody></Table>
          {!wrong && <button className="btn" type="button" style={{ marginTop: 16 }} disabled={busy} onClick={() => ask(rows, true)}>Add {state.rows.length} members</button>}
        </div>
      )}
    </div>
  );
}
