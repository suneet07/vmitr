import { today } from '../../../shared/format.js';
import { Invalid } from './errors.js';

/* The checks every *.validation.js file is made of. Each takes the request's body, the field's name and the words
   for that field, and returns a clean value or throws Invalid. */

export const text = (body, name, label, { max = 200, optional = false } = {}) => {
  const value = String(body[name] ?? '').trim();
  if (!value && !optional) throw new Invalid(`Please fill in ${label}.`);
  if (value.length > max) throw new Invalid(`Please keep ${label} under ${max} characters.`);
  return value;
};

export const choice = (body, name, label, allowed) => {
  const value = String(body[name] ?? '');
  if (!allowed.includes(value)) throw new Invalid(`Please choose ${label}.`);
  return value;
};

export const yes = (body, name) => body[name] === 'yes' || body[name] === true;

/* A field that can be sent once or several times, always as a list */
export const list = (body, name) => [body[name] ?? []].flat().map(String);

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isId = value => uuid.test(value ?? '');
export const id = (body, name, label, { optional = false } = {}) => {
  const value = String(body[name] ?? '');
  if (!value && optional) return null;
  if (!isId(value)) throw new Invalid(`Please choose ${label}.`);
  return value;
};

export const whole = (body, name, label, min, max) => {
  const value = Number(String(body[name] ?? '').replace(/[,\s₹]/g, '') || NaN);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Invalid(`Please enter ${label} as a whole number from ${min.toLocaleString('en-IN')} to ${max.toLocaleString('en-IN')}.`);
  }
  return value;
};

export const isDate = value =>
  /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
export const date = (body, name, label, { optional = false, past = false } = {}) => {
  const value = String(body[name] ?? '');
  if (!value && optional) return null;
  if (!isDate(value) || value < '2000-01-01' || value > '2100-01-01') throw new Invalid(`Please enter a valid date for ${label}.`);
  if (past && value > today()) throw new Invalid(`The date for ${label} cannot be in the future.`);
  return value;
};

export const clock = (body, name, label) => {
  const value = String(body[name] ?? '');
  if (!/^([01]\d|2[0-3]):[0-5]\d/.test(value)) throw new Invalid(`Please choose ${label}.`);
  return value;
};

export const cleanPhone = value => {
  const digits = value.replace(/[^\d+]/g, '');
  if (/^(\+?91|0)?[6-9]\d{9}$/.test(digits)) return `+91${digits.slice(-10)}`;
  return /^\+(?!91)\d{8,15}$/.test(digits) ? digits : null;
};
export const phone = (body, name, { optional = false } = {}) => {
  const value = text(body, name, 'the phone number', { max: 30, optional });
  if (!value) return '';
  const clean = cleanPhone(value);
  if (!clean) throw new Invalid('Please enter a 10-digit Indian mobile number, or start with + and the country code.');
  return clean;
};

export const isEmail = value => value.length <= 200 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(value);
export const email = (body, name, { optional = false } = {}) => {
  const value = text(body, name, 'the email address', { optional }).toLowerCase();
  if (value && !isEmail(value)) throw new Invalid('Please check the email address.');
  return value;
};

export const link = (body, name, label) => {
  const value = text(body, name, label, { max: 500, optional: true });
  if (!value) return '';
  const full = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  if (!URL.canParse(full) || !new URL(full).hostname.includes('.')) throw new Invalid(`Please check ${label}.`);
  return full;
};

export const gstin = body => {
  const value = text(body, 'gstin', 'the GSTIN', { max: 15, optional: true }).toUpperCase();
  if (value && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z1-9]Z[A-Z\d]$/.test(value)) {
    throw new Invalid('Please check the GSTIN. It has 15 letters and numbers.');
  }
  return value;
};

/* For the public forms */
export const consent = body => {
  if (!yes(body, 'consent')) throw new Invalid('Please read and accept the privacy notice.');
};

/* The page of a long list, from the address: ?page=2 */
export const pageOf = query => Math.min(Math.max(1, Number.parseInt(query.page, 10) || 1), 10000);

/* Text for "like", with its special signs switched off */
export const likeOf = words => `%${words.replace(/[\\%_]/g, '\\$&')}%`;
