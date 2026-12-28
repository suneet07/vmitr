import { addDays, day, longDay, money, plural, time, today } from '../../../../shared/format.js';
import { record } from '../activity/activity.service.js';
import * as emails from '../emails/emails.model.js';
import { tell } from '../emails/emails.service.js';
import { weeks } from '../mentoring/weeks.js';
import * as members from '../members/members.model.js';
import * as model from './reminders.model.js';

async function remindVisitors(now) {
  for (const row of await model.visits('confirmed', addDays(now, 1), addDays(now, 1))) {
    const when = `${longDay(row.held_on)} at ${time(row.start_time)}`;
    await tell('visit_reminder', row.email, { name: row.name, chapter: row.chapter, when, venue: row.venue }, { once: `visit_reminder:${row.id}:${row.held_on}` });
  }
  for (const row of await model.visits('attended', addDays(now, -7), addDays(now, -1))) {
    await tell('visit_thanks', row.email, { name: row.name, chapter: row.chapter }, { href: `/apply/${row.slug}`, once: `visit_thanks:${row.id}` });
  }
  for (const row of await model.visits('missed', addDays(now, -7), addDays(now, -1))) {
    await tell('visit_missed', row.email, { name: row.name, chapter: row.chapter }, { href: `/visit/${row.slug}`, once: `visit_missed:${row.id}` });
  }
}

async function remindSpeakers(now) {
  for (const row of await model.talks(addDays(now, 1), addDays(now, 3))) {
    const values = { name: row.name, chapter: row.chapter, when: longDay(row.held_on), topic: row.topic || 'not chosen yet' };
    await tell('speaker_reminder', row.email, values, { href: '/dashboard/meetings', once: `speaker:${row.meeting_id}:${row.member_id}` });
  }
}

/* 30 days before, 7 days before, on the day, and once a week late */
async function remindRenewals(now) {
  for (const row of await model.renewals(addDays(now, -60), addDays(now, 30))) {
    const step = row.days <= -7 ? 'late' : row.days <= 0 ? 0 : row.days <= 7 ? 7 : 30;
    const kind = step === 'late' ? 'renewal_late' : 'renewal';
    await tell(kind, row.email, { name: row.name, when: day(row.renews_on) }, { href: '/dashboard/membership', once: `renewal:${row.id}:${row.renews_on}:${step}` });
  }
}

/* Each week's task, for the new member and for the mentor */
async function remindMentoring() {
  for (const row of await model.mentoringPairs()) {
    for (const [me, other] of [['a', 'b'], ['b', 'a']]) {
      const values = { name: row[`${me}_name`], mentor: row[`${other}_name`], week: row.week, task: weeks[row.week - 1] };
      await tell('mentoring', row[`${me}_email`], values, { href: '/dashboard/meetings', once: `mentoring:${row.mentee_id}:${row[me]}:${row.week}` });
    }
  }
}

/* At most twice a year */
async function askForFeedback(now) {
  const half = `${now.slice(0, 4)}-${now.slice(5, 7) <= '06' ? 1 : 2}`;
  for (const row of await model.quiet()) {
    await tell('feedback', row.email, { name: row.name }, { href: '/dashboard/feedback', once: `feedback:${row.id}:${half}` });
  }
}

/* Where the owner of an open payment can pay it */
const payAt = row => (row.kind === 'joining' ? `/application/${row.track_code}` : row.kind === 'event' ? '/dashboard/events' : '/dashboard/membership');

async function remindPayments() {
  for (const row of await model.openPayments()) {
    await tell('payment_due', row.email, { name: row.name, label: row.label, amount: money(row.total) },
      { href: payAt(row), once: `payment_due:${row.id}:${row.days < 10 ? 3 : 10}` });
  }
}

async function remindReferrals() {
  for (const row of await model.waitingReferrals()) {
    await tell('referral_waiting', row.email, { name: row.name, from: row.from, contact: row.contact_name },
      { href: '/dashboard/referrals', once: `referral_waiting:${row.id}` });
  }
}

async function tellAbsent(now) {
  for (const row of await model.absences(addDays(now, -6), now)) {
    await tell('absence', row.email, { name: row.name, chapter: row.chapter, when: longDay(row.held_on) },
      { href: '/dashboard/meetings', once: `absence:${row.meeting}:${row.id}` });
  }
}

async function remindCourses(now) {
  for (const row of await model.dueCourses(now, addDays(now, 3))) {
    await tell('training_due', row.email, { name: row.name, course: row.title, when: day(row.due_on) },
      { href: `/dashboard/training/${row.course_id}`, once: `training_due:${row.id}:${row.due_on}` });
  }
}

/* Once a month for each membership lead and chapter head */
async function askAboutRenewals(now) {
  for (const row of await model.uncheckedRenewals()) {
    for (const lead of await members.leadersOf(row.id, ['head', 'joining'])) {
      await tell('renewal_check', lead.email, { name: lead.name, chapter: row.name, members: row.members },
        { href: `/dashboard/chapter/${row.slug}/renewals`, once: `renewal_check:${row.id}:${lead.id}:${now.slice(0, 7)}` });
    }
  }
}

async function congratulate(now) {
  for (const row of await model.anniversaries()) {
    await tell('anniversary', row.email, { name: row.name, chapter: row.chapter, years: plural(row.years, 'year') },
      { href: '/dashboard/history', once: `anniversary:${row.id}:${now.slice(0, 4)}` });
  }
}

/* Everything Vmitr sends by itself, once a day. Each email has its own key, so running this again sends nothing twice.
   Returns how many emails were written. */
export async function runDaily() {
  const now = today();
  const start = await emails.lastId();
  await remindVisitors(now);
  await remindSpeakers(now);
  await remindRenewals(now);
  await remindMentoring();
  await askForFeedback(now);
  await remindPayments();
  await remindReferrals();
  await tellAbsent(now);
  await remindCourses(now);
  await askAboutRenewals(now);
  await congratulate(now);
  await emails.removeOld(); /* the email log keeps two years */
  await model.removeOldQuestions();
  return emails.countAfter(start);
}

export async function runByHand(me) {
  const count = await runDaily();
  await record(me, 'Ran the daily reminders by hand');
  return count;
}
