import { text } from '../../utils/checks.js';

export const group = body => ({
  name: text(body, 'name', 'the name', { max: 80 }),
  about: text(body, 'about', 'what it is about', { max: 500, optional: true }),
  is_open: body.is_open !== 'no' && body.is_open !== false,
});

export const post = body => ({ body: text(body, 'body', 'your message', { max: 3000 }) });
