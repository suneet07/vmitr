import { choice, id, text } from '../../utils/checks.js';

export function request(body) {
  const field = choice(body, 'field', 'what to change', ['name', 'company', 'category']);
  const value = field === 'category' ? id(body, 'category', 'a category') : text(body, 'value', 'the new text');
  return { field, value };
}

export const answer = body => ({ answer: choice(body, 'answer', 'an answer', ['approved', 'declined']) });
