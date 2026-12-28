import { text, yes } from '../../utils/checks.js';

export const news = body => ({
  title: text(body, 'title', 'the title', { max: 150 }),
  body: text(body, 'body', 'the text', { max: 4000 }),
  is_public: yes(body, 'is_public'),
});
