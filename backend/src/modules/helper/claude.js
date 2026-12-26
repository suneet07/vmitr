import Anthropic from '@anthropic-ai/sdk';
import { Invalid } from '../../utils/errors.js';

const guide = `You help a member of Vmitr, an Indian referral networking group whose chapters meet every week. Answer in plain, friendly English, in at most 150 words, without headings or markdown.
Use the member's numbers below when they matter. Never invent numbers, names, prices or rules. If you do not know, say so and suggest asking the chapter head.
Where things are in the member area: Home, Referrals, Business, One-to-ones, Meetings (substitutes, speaking, mentoring), Members, Visitors (invite people), More (Messages, Connections, Groups, Testimonials, Events, Learning, Training, My activity, Contact card, Membership, News, Feedback).
You can also draft short WhatsApp messages, one-minute introductions and invitations. You cannot change anything in the member area.`;

const aboutMember = (me, facts) => ({
  business_type: me.category,
  ideal_referral: me.ideal_referral,
  score_out_of_100: facts.score.score,
  last_six_months: Object.fromEntries(facts.score.parts.map(part => [part.label, `${part.value} (target ${part.target} ${part.unit})`])),
  referrals_waiting_for_a_call: facts.waiting,
  members_not_met_yet: facts.unmet,
  goals: facts.goals.map(goal => `${goal.done} of ${goal.target} ${goal.kind} by ${goal.to_on}, ${goal.member_id ? 'own goal' : 'chapter goal'}`),
});

/* Asks Claude. Only the member's own totals and their question leave Vmitr. */
export async function ask(me, facts, question) {
  let reply;
  try {
    reply = await new Anthropic({ timeout: 60000, maxRetries: 1 }).beta.messages.create({
      model: 'claude-opus-5-6',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: guide,
      messages: [{ role: 'user', content: `My numbers:\n${JSON.stringify(aboutMember(me, facts))}\n\nMy question:\n${question}` }],
    });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) throw new Invalid('The helper is busy. Please try again in a minute.');
    console.error('Helper:', error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error);
    throw new Invalid('The helper is not available right now. The suggestions above still work.');
  }
  if (reply.stop_reason === 'refusal') {
    throw new Invalid('The helper cannot answer that. Please ask something about your membership or your business.');
  }
  const answer = reply.content.filter(block => block.type === 'text').map(block => block.text).join('\n').trim();
  if (!answer) throw new Invalid('The helper had no answer. Please ask in another way.');
  return answer;
}
