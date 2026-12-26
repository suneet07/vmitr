import { text, whole } from '../../utils/checks.js';

export const feedback = body => ({
  score: whole(body, 'score', 'a score', 1, 5),
  comment: text(body, 'comment', 'the comment', { max: 1000, optional: true }),
});
