import { Invalid } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as scores from '../scores/scores.service.js';
import * as settings from '../settings/settings.model.js';
import * as model from './renewals.model.js';

export async function list(chapter) {
  const [rows, all, { renewal_needs_answer: needed }] = await Promise.all([
    model.ofChapter(chapter.id), scores.ofChapter(chapter.id), settings.get(),
  ]);
  const score = Object.fromEntries(all.map(row => [row.id, row.score]));
  return { rows: rows.map(row => ({ ...row, score: score[row.id] ?? 0 })), needed };
}

export async function answer(me, chapter, memberId, values) {
  const member = await model.save(chapter.id, memberId, { ...values, answered_by: me.id });
  if (!member) throw new Invalid('This member has no renewal date.');
  await record(me, `Answered ${member.name}’s renewal: ${values.answer === 'yes' ? 'can renew' : 'talk first'}`, chapter.id);
}

/* Stops a renewal the chapter said no to, or has not answered when Vmitr asks for an answer first.
   Returns the words for the member, or null when nothing is in the way. */
export async function obstacle(member) {
  if (!member.renews_on) return null;
  const [review, { renewal_needs_answer: needed }] = await Promise.all([model.find(member.id, member.renews_on), settings.get()]);
  if (review?.answer === 'no') return 'Your chapter would like to talk to you before you renew. Please contact your membership lead or chapter head.';
  return needed && !review ? 'Your chapter looks at each renewal first. You can pay as soon as they have answered.' : null;
}
