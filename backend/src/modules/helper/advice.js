import { number, plural } from '../../../../shared/format.js';

/* What to do next, worked out from the member's numbers alone: [title, text, page, label] */
export function advice(facts) {
  const { score } = facts;
  const { next } = score;
  const how = {
    attendance: ['Protect your attendance', 'If you cannot come, name a substitute under Meetings. It counts as attended.', '/dashboard/meetings', 'See meetings'],
    referrals: ['Give one more referral', `You gave ${plural(score.referrals, 'referral')} in six months. Look at what members ask for this week.`, '/dashboard/members', 'See what they ask for'],
    meets: ['Meet another member', `You had ${plural(score.meets, 'one-to-one')} in six months. Pick someone whose customers are like yours.`, '/dashboard/members', 'Choose a member'],
    visitors: ['Invite a visitor', `${plural(score.visitors, 'visitor')} came through you in six months.`, '/dashboard/visitors', 'Invite someone'],
    learning: ['Spend an hour learning', 'A short Vmitr course adds learning hours by itself.', '/dashboard/training', 'See the courses'],
  }[next.key];
  const old = facts.old ? `, ${number(facts.old)} for more than a week` : '';
  return [
    facts.waiting && ['Call your referrals', `${plural(facts.waiting, 'person is', 'people are')} waiting for your first call${old}.`, '/dashboard/referrals', 'See referrals'],
    !facts.profile && ['Finish your profile', 'Members can only refer you when they know what a good referral looks like.', '/dashboard/profile', 'Open my profile'],
    next.got < next.worth && how,
    facts.unmet > 0 && next.key !== 'meets' && ['Meet someone new', `You have not had a one-to-one with ${plural(facts.unmet, 'member')} of your chapter in six months.`, '/dashboard/members', 'Choose a member'],
    !facts.ask && ['Write your weekly ask', 'One clear line helps your chapter think of people for you.', '/dashboard/profile', 'Write it'],
  ].filter(Boolean).slice(0, 4);
}
