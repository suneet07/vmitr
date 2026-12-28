import { id, text, yes } from '../../utils/checks.js';

export const ask = body => ({ member: id(body, 'member', 'a member') });
export const write = body => ({ ...ask(body), text: text(body, 'text', 'the testimonial', { max: 2000 }) });
export const show = body => ({ shown: yes(body, 'shown') });
