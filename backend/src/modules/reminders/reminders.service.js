import { addDays, day, longDay, time, today } from '../../../../shared/format.js';
import { record } from '../activity/activity.service.js';
import * as emails from '../emails/emails.model.js';
import { tell } from '../emails/emails.service.js';
import { weeks } from '../mentoring/weeks.js';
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
  await emails.removeOld(); /* the email log keeps two years */
  await model.removeOldQuestions();
  return emails.countAfter(start);
}

export async function runByHand(me) {
  const count = await runDaily();
  await record(me, 'Ran the daily reminders by hand');
  return count;
}
