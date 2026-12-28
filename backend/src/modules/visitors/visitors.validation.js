import { visitorStatus } from '../../../../shared/format.js';
import { choice, consent, email, id, isId, phone, text } from '../../utils/checks.js';

/* A member invites someone */
export const invitation = body => ({
  meeting: id(body, 'meeting', 'a meeting'),
  visitor: {
    name: text(body, 'name', 'the visitor’s name', { max: 100 }),
    company: text(body, 'company', 'the business', { optional: true }),
    phone: phone(body, 'phone'),
    email: email(body, 'email', { optional: true }),
  },
});

/* A leader adds someone who already said yes */
export function added(body) {
  const { meeting, visitor } = invitation(body);
  return {
    meeting,
    invited_by: id(body, 'invited_by', 'who invited them', { optional: true }),
    visitor: { ...visitor, business_type: text(body, 'business_type', 'the type of business', { max: 100, optional: true }) },
  };
}

export const status = body => ({ status: choice(body, 'status', 'a stage', Object.keys(visitorStatus)) });

/* The public form. `website` is a hidden field that only bots fill in. */
export function booking(body) {
  if (body.website) return { bot: true };
  consent(body);
  return {
    meeting: id(body, 'meeting', 'a date'),
    invite: isId(body.invite) ? body.invite : null,
    by: String(body.by ?? ''),
    visitor: {
      name: text(body, 'name', 'your name', { max: 100 }),
      company: text(body, 'company', 'your business name'),
      business_type: text(body, 'business_type', 'what your business does', { max: 100 }),
      phone: phone(body, 'phone'),
      email: email(body, 'email', { optional: true }),
    },
  };
}
