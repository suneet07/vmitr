import * as feedback from '../feedback/feedback.model.js';
import * as model from './analytics.model.js';

export async function overview() {
  const [months, chapters, mood, comments, tests] = await Promise.all([
    model.months(), model.chapters(), feedback.mood(), feedback.comments(), model.testPayments(),
  ]);
  return { months, chapters, mood, comments, test_payments: tests };
}
