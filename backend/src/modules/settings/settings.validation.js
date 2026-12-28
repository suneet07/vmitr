import { gstin, list, text, whole, yes } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';
import { scoreParts } from '../scores/score-parts.js';

export const renewals = body => ({ renewal_needs_answer: yes(body, 'renewal_needs_answer') });

export function seller(body) {
  const percent = String(body.gst_percent ?? '').trim();
  if (percent && !/^\d{1,2}(\.\d{1,2})?$/.test(percent)) throw new Invalid('Please enter the GST rate as a number, such as 18.');
  const values = {
    legal_name: text(body, 'legal_name', 'the name on invoices'),
    address: text(body, 'address', 'the address', { max: 500, optional: true }),
    gstin: gstin(body),
    sac: text(body, 'sac', 'the SAC code', { max: 10, optional: true }),
    gst_percent: percent || null,
    invoice_prefix: text(body, 'invoice_prefix', 'the start of invoice numbers', { max: 4 }).toUpperCase(),
    late_days: whole(body, 'late_days', 'the days before a late fee', 0, 90),
  };
  if (!/^[A-Z0-9-]+$/.test(values.invoice_prefix)) throw new Invalid('Invoice numbers can start with letters and numbers only.');
  if (percent && !values.gstin) throw new Invalid('A GST rate needs your GSTIN too.');
  return values;
}

/* { attendance: [points, target], ... } */
export function points(body) {
  const values = {};
  for (const [key, part] of Object.entries(scoreParts)) {
    const label = part.label.toLowerCase();
    values[key] = [whole(body, `worth-${key}`, `the points for ${label}`, 0, 100), whole(body, `full-${key}`, `the target for ${label}`, 1, 500)];
  }
  if (Object.values(values).reduce((sum, [worth]) => sum + worth, 0) !== 100) throw new Invalid('The points should add up to 100.');
  return values;
}

const kinds = ['text', 'visitors', 'members', 'speaker', 'numbers', 'news', 'learning'];

export function agenda(body) {
  const [titles, minutes, texts] = ['title', 'minutes', 'text'].map(name => list(body, name));
  const parts = list(body, 'kind').map((kind, index) => ({
    kind,
    title: (titles[index] ?? '').trim().slice(0, 100),
    minutes: Number(minutes[index]),
    text: (texts[index] ?? '').trim().slice(0, 600),
  })).filter(part => part.title);
  if (!parts.length || parts.length > 30) throw new Invalid('Please keep between 1 and 30 parts.');
  if (parts.some(part => !kinds.includes(part.kind) || !(part.minutes >= 0.5 && part.minutes <= 120))) {
    throw new Invalid('Please give each part a time from half a minute to 120 minutes.');
  }
  return parts;
}
