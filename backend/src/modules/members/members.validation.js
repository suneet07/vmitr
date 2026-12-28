import { jobNames, memberStatus } from '../../../../shared/format.js';
import { choice, date, email, id, isId, list, phone, text, yes } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';

export function member(body) {
  const chapter = id(body, 'chapter_id', 'a chapter', { optional: true });
  const values = {
    name: text(body, 'name', 'the name', { max: 100 }),
    company: text(body, 'company', 'the business name', { optional: true }),
    email: email(body, 'email'),
    phone: phone(body, 'phone'),
    chapter_id: chapter,
    category_id: id(body, 'category_id', 'a category', { optional: !chapter }),
    category_exception: yes(body, 'category_exception'),
    joined_on: date(body, 'joined_on', 'joining'),
    renews_on: date(body, 'renews_on', 'renewal', { optional: true }),
    is_admin: yes(body, 'is_admin'),
    sponsor_id: id(body, 'sponsor_id', 'a member', { optional: true }),
  };
  const oversight = { regions: list(body, 'regions').filter(isId), advises: list(body, 'advises').filter(isId) };
  if (!chapter && !values.is_admin && !oversight.regions.length && !oversight.advises.length) {
    throw new Invalid('Please choose a chapter. Only people who look after chapters can be without one.');
  }
  const chosen = list(body, 'jobs');
  return { values, oversight, jobs: chapter ? Object.keys(jobNames).filter(job => chosen.includes(job)) : [] };
}

export const status = body => ({ status: choice(body, 'status', 'a status', Object.keys(memberStatus)) });

export function erase(body) {
  if (body.confirm !== 'ERASE') throw new Invalid('Type ERASE to confirm.');
}
