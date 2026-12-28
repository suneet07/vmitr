import { NotFound } from '../../utils/errors.js';
import * as model from './cards.model.js';

export async function find(code) {
  const person = await model.find(code);
  if (!person) throw new NotFound();
  return person;
}

const safe = value => value.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/* The card in the format phones use for contacts */
export const vcard = person => [
  'BEGIN:VCARD', 'VERSION:3.0', `FN:${safe(person.name)}`, `N:${safe(person.name)};;;;`,
  person.company && `ORG:${safe(person.company)}`,
  person.category && `TITLE:${safe(person.category)}`,
  `TEL;TYPE=CELL:${person.phone}`, `EMAIL:${safe(person.email)}`,
  person.website && `URL:${person.website}`,
  'END:VCARD',
].filter(Boolean).join('\r\n');
