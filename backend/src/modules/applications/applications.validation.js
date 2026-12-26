import { choice, consent, email, gstin, id, phone, text, whole, yes } from '../../utils/checks.js';

/* The public form. `website` is a hidden field that only bots fill in. */
export function application(body) {
  if (body.website) return { bot: true };
  consent(body);
  return {
    by: String(body.by ?? ''),
    values: {
      category_id: id(body, 'category', 'your type of business'),
      name: text(body, 'name', 'your name', { max: 100 }),
      company: text(body, 'company', 'your business name'),
      email: email(body, 'email'),
      phone: phone(body, 'phone'),
      gstin: gstin(body),
      about: text(body, 'about', 'what your business does', { max: 1500 }),
      experience: text(body, 'experience', 'your experience', { max: 1000, optional: true }),
      years: body.years ? whole(body, 'years', 'the number of years', 1, 3) : null,
    },
  };
}

export const review = body => ({
  step: choice(body, 'step', 'an answer', ['recommended', 'declined']),
  note: text(body, 'note', 'the note', { max: 1000, optional: true }),
});

export const approval = body => ({ category: id(body, 'category', 'the category'), exception: yes(body, 'exception') });
