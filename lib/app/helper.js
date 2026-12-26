import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { sql } from './db';
import { number, plural } from './format';
import { goalsFor } from './goals';
import { bestStep, scores } from './score';

export const helperReady = Boolean(process.env.ANTHROPIC_API_KEY);
export const dailyQuestions = 20;

/* The member's own numbers, with no names or contact details in them */
export async function ownFacts(me) {
  const [[score], goals, [row]] = await Promise.all([
    scores({ member: me.id }), goalsFor(me.chapter_id, me.id),
    sql`select
      (select count(*) from referrals where receiver_id = ${me.id} and status in ('new', 'no_reply'))::int as waiting,
      (select count(*) from referrals where receiver_id = ${me.id} and status in ('new', 'no_reply') and status_at < now() - interval '7 days')::int as old,
      (select count(*) from members m where m.chapter_id = ${me.chapter_id} and m.status = 'active' and m.id <> ${me.id} and not exists (select from one_to_ones where met_on > india_today() - 182 and ((member_id = ${me.id} and other_id = m.id) or (other_id = ${me.id} and member_id = m.id))))::int as unmet,
      (select count(*) from visitors v join meetings w on w.id = v.meeting_id where v.invited_by = ${me.id} and w.held_on > india_today() - 90)::int as invited`,
  ]);
  return { score, goals, ...row, profile: Boolean(me.about && me.ideal_referral), ask: Boolean(me.weekly_ask) };
}

/* What to do next, worked out from the numbers alone */
export function advice(facts) {
  const next = bestStep(facts.score);
  const how = {
    attendance: ['Protect your attendance', 'If you cannot come, name a substitute under Meetings. It counts as attended.', '/dashboard/meetings', 'See meetings'],
    referrals: ['Give one more referral', `You gave ${plural(facts.score.referrals, 'referral')} in six months. Look at what members ask for this week.`, '/dashboard/members', 'See what they ask for'],
    meets: ['Meet another member', `You had ${plural(facts.score.meets, 'one-to-one')} in six months. Pick someone whose customers are like yours.`, '/dashboard/members', 'Choose a member'],
    visitors: ['Invite a visitor', `${plural(facts.score.visitors, 'visitor')} came through you in six months.`, '/dashboard/visitors', 'Invite someone'],
    learning: ['Spend an hour learning', 'A short Vmitr course adds learning hours by itself.', '/dashboard/training', 'See the courses'],
  }[next.key];
  return [
    facts.waiting && ['Call your referrals', `${plural(facts.waiting, 'person is', 'people are')} waiting for your first call${facts.old ? `, ${number(facts.old)} for more than a week` : ''}.`, '/dashboard/referrals', 'See referrals'],
    !facts.profile && ['Finish your profile', 'Members can only refer you when they know what a good referral looks like.', '/dashboard/profile', 'Open my profile'],
    next.got < next.worth && how,
    facts.unmet > 0 && next.key !== 'meets' && ['Meet someone new', `You have not had a one-to-one with ${plural(facts.unmet, 'member')} of your chapter in six months.`, '/dashboard/members', 'Choose a member'],
    !facts.ask && ['Write your weekly ask', 'One clear line helps your chapter think of people for you.', '/dashboard/profile', 'Write it'],
  ].filter(Boolean).slice(0, 4);
}

const guide = `You help a member of Vmitr, an Indian referral networking group whose chapters meet every week. Answer in plain, friendly English, in at most 150 words, without headings or markdown.
Use the member's numbers below when they matter. Never invent numbers, names, prices or rules. If you do not know, say so and suggest asking the chapter head.
Where things are in the member area: Home, Referrals, Business, One-to-ones, Meetings (substitutes, speaking, mentoring), Members, Visitors (invite people), More (Messages, Connections, Groups, Testimonials, Events, Learning, Training, My activity, Contact card, Membership, News, Feedback).
You can also draft short WhatsApp messages, one-minute introductions and invitations. You cannot change anything in the member area.`;

/* Asks Claude. Returns { text } or { error }. Only the member's own totals and their question leave Vmitr. */
export async function ask(me, facts, question) {
  const about = { business_type: me.category, ideal_referral: me.ideal_referral, score_out_of_100: facts.score.score, last_six_months: Object.fromEntries(facts.score.parts.map(part => [part.label, `${part.value} (target ${part.target} ${part.unit})`])), referrals_waiting_for_a_call: facts.waiting, members_not_met_yet: facts.unmet, goals: facts.goals.map(goal => `${goal.done} of ${goal.target} ${goal.kind} by ${goal.to_on}, ${goal.member_id ? 'own goal' : 'chapter goal'}`) };
  try {
    const reply = await new Anthropic({ timeout: 60000, maxRetries: 1 }).beta.messages.create({
      model: 'claude-opus-5-6',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: guide,
      messages: [{ role: 'user', content: `My numbers:\n${JSON.stringify(about)}\n\nMy question:\n${question}` }],
    });
    if (reply.stop_reason === 'refusal') return { error: 'The helper cannot answer that. Please ask something about your membership or your business.' };
    const text = reply.content.filter(block => block.type === 'text').map(block => block.text).join('\n').trim();
    return text ? { text } : { error: 'The helper had no answer. Please ask in another way.' };
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return { error: 'The helper is busy. Please try again in a minute.' };
    console.error('Helper:', error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error);
    return { error: 'The helper is not available right now. The suggestions above still work.' };
  }
}
