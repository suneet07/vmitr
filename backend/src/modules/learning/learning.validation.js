import { learningKinds } from '../../../../shared/format.js';
import { choice, date, text, whole } from '../../utils/checks.js';

export const learning = body => ({
  kind: choice(body, 'kind', 'the kind of learning', Object.keys(learningKinds)),
  title: text(body, 'title', 'what you learned from'),
  hours: whole(body, 'hours', 'the hours', 1, 10),
  learned_on: date(body, 'learned_on', 'the learning', { past: true }),
});
