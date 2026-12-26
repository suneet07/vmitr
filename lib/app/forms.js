import 'server-only';
import { unstable_rethrow } from 'next/navigation';
import { today } from './format';

/* A mistake the person can fix; its text is shown on the form */
export class Problem extends Error {}

/* Wraps a form action, so mistakes come back to the form and anything unexpected is logged */
export const action = run => async (previous, form) => {
  try {
    return (await run(form)) ?? {};
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof Problem) return { error: error.message };
    console.error(error);
    return { error: 'Something went wrong on our side. Nothing was saved. Please try again.' };
  }
};

export const text = (form, name, label, { max = 200, optional = false } = {}) => {
  const value = String(form.get(name) ?? '').trim();
  if (!value && !optional) throw new Problem(`Please fill in ${label}.`);
  if (value.length > max) throw new Problem(`Please keep ${label} under ${max} characters.`);
  return value;
};

export const choice = (form, name, label, allowed) => {
  const value = String(form.get(name) ?? '');
  if (!allowed.includes(value)) throw new Problem(`Please choose ${label}.`);
  return value;
};

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isId = value => uuid.test(value ?? '');
export const id = (form, name, label, { optional = false } = {}) => {
  const value = String(form.get(name) ?? '');
  if (!value && optional) return null;
  if (!isId(value)) throw new Problem(`Please choose ${label}.`);
  return value;
};

export const whole = (form, name, label, min, max) => {
  const value = Number(String(form.get(name) ?? '').replace(/[,\s₹]/g, '') || NaN);
  if (!Number.isInteger(value) || value < min || value > max) throw new Problem(`Please enter ${label} as a whole number from ${min.toLocaleString('en-IN')} to ${max.toLocaleString('en-IN')}.`);
  return value;
};

export const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
export const date = (form, name, label, { optional = false, past = false } = {}) => {
  const value = String(form.get(name) ?? '');
  if (!value && optional) return null;
  if (!isDate(value) || value < '2000-01-01' || value > '2100-01-01') throw new Problem(`Please enter a valid date for ${label}.`);
  if (past && value > today()) throw new Problem(`The date for ${label} cannot be in the future.`);
  return value;
};

export const cleanPhone = value => {
  const digits = value.replace(/[^\d+]/g, '');
  if (/^(\+?91|0)?[6-9]\d{9}$/.test(digits)) return `+91${digits.slice(-10)}`;
  return /^\+(?!91)\d{8,15}$/.test(digits) ? digits : null;
};
export const phone = (form, name, { optional = false } = {}) => {
  const value = text(form, name, 'the phone number', { max: 30, optional });
  if (!value) return '';
  return cleanPhone(value) ?? (() => { throw new Problem('Please enter a 10-digit Indian mobile number, or start with + and the country code.'); })();
};

export const isEmail = value => value.length <= 200 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(value);
export const email = (form, name, { optional = false } = {}) => {
  const value = text(form, name, 'the email address', { optional }).toLowerCase();
  if (value && !isEmail(value)) throw new Problem('Please check the email address.');
  return value;
};

export const link = (form, name, label) => {
  const value = text(form, name, label, { max: 500, optional: true });
  if (!value) return '';
  const full = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  if (!URL.canParse(full) || !new URL(full).hostname.includes('.')) throw new Problem(`Please check ${label}.`);
  return full;
};

export const gstin = form => {
  const value = text(form, 'gstin', 'the GSTIN', { max: 15, optional: true }).toUpperCase();
  if (value && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z1-9]Z[A-Z\d]$/.test(value)) throw new Problem('Please check the GSTIN. It has 15 letters and numbers.');
  return value;
};
