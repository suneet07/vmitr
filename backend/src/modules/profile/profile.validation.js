import { gstin, link, phone, text, yes } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';

export function profile(body) {
  const pan = text(body, 'pan', 'the PAN', { max: 10, optional: true }).toUpperCase();
  if (pan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(pan)) throw new Invalid('Please check the PAN. It looks like ABCDE1234F.');
  return {
    phone: phone(body, 'phone'),
    about: text(body, 'about', 'the description', { max: 1500, optional: true }),
    keywords: text(body, 'keywords', 'the keywords', { max: 300, optional: true }),
    ideal_referral: text(body, 'ideal_referral', 'your ideal referral', { max: 600, optional: true }),
    weekly_ask: text(body, 'weekly_ask', 'this week’s ask', { max: 300, optional: true }),
    introduction: text(body, 'introduction', 'your introduction', { max: 1200, optional: true }),
    video: link(body, 'video', 'the video link'),
    linkedin: link(body, 'linkedin', 'the LinkedIn link'),
    instagram: link(body, 'instagram', 'the Instagram link'),
    facebook: link(body, 'facebook', 'the Facebook link'),
    website: link(body, 'website', 'the website address'),
    city: text(body, 'city', 'the area', { max: 80, optional: true }),
    gstin: gstin(body),
    pan,
  };
}

export const card = body => ({ card_public: yes(body, 'card_public') });
