import { helperReady } from '../../config/env.js';
import { Invalid } from '../../utils/errors.js';
import * as goals from '../goals/goals.model.js';
import * as scores from '../scores/scores.service.js';
import { advice } from './advice.js';
import * as claude from './claude.js';
import * as model from './helper.model.js';

const dailyQuestions = 20;

/* The member's own numbers, with no names or contact details in them */
async function factsOf(me) {
  const [score, running, counts] = await Promise.all([
    scores.ofMember(me.id), goals.forMember(me.chapter_id, me.id), model.facts(me),
  ]);
  return { score, goals: running, ...counts, profile: Boolean(me.about && me.ideal_referral), ask: Boolean(me.weekly_ask) };
}

export const suggestions = async me => ({ steps: advice(await factsOf(me)), ready: helperReady, daily: dailyQuestions });

export async function ask(me, question) {
  if (!helperReady) throw new Invalid('Questions are not switched on yet. The suggestions above come from your own numbers.');
  if (await model.askedToday(me.id) >= dailyQuestions) {
    throw new Invalid(`You can ask ${dailyQuestions} questions a day. Please come back tomorrow.`);
  }
  await model.countQuestion(me.id);
  return claude.ask(me, await factsOf(me), question);
}
