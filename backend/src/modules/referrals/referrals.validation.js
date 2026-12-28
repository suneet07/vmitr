import { heat, referralStatus } from '../../../../shared/format.js';
import { choice, email, id, phone, text, whole, yes } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';

export function referral(body) {
  const values = {
    receiver_id: id(body, 'receiver', 'who the referral is for'),
    own_need: yes(body, 'own_need'),
    contact_name: text(body, 'contact_name', 'the contact’s name'),
    contact_phone: phone(body, 'contact_phone', { optional: true }),
    contact_email: email(body, 'contact_email', { optional: true }),
    introduced: text(body, 'introduced', 'what you have already done', { optional: true }),
    note: text(body, 'note', 'the note', { max: 1000, optional: true }),
    heat: whole(body, 'heat', 'how ready they are', 1, heat.length - 1),
  };
  if (!values.contact_phone && !values.contact_email) {
    throw new Invalid('Please add a phone number or an email address, so the member can get in touch.');
  }
  return values;
}

export const status = body => ({ status: choice(body, 'status', 'a status', Object.keys(referralStatus)) });
