import { periods, readPeriod } from '../../utils/dates.js';
import * as changeRequests from '../change-requests/change-requests.model.js';
import * as meetings from '../meetings/meetings.model.js';
import * as stats from '../stats/stats.service.js';
import * as model from './dashboards.model.js';

/* The three home pages. Each has the same overview for its own people, and what to do next. */

export async function forMember(me, chosen) {
  const period = readPeriod(chosen);
  await meetings.planComing(me.chapter_id);
  const [overview, tasks, [meeting]] = await Promise.all([
    stats.overview({ member: me.id }, period), model.memberTasks(me), meetings.coming(me.chapter_id, 1),
  ]);
  return { period, periods, overview, ...tasks, meeting: meeting ?? null };
}

export async function forChapter(chapter, chosen) {
  const period = readPeriod(chosen);
  await meetings.planComing(chapter.id);
  const [overview, late, next, quiet] = await Promise.all([
    stats.overview({ chapter: chapter.id }, period), model.unsubmitted(chapter.id), model.nextMeeting(chapter.id), model.quietMembers(chapter.id),
  ]);
  return { period, periods, overview, late: late ?? null, next: next ?? null, quiet };
}

export async function forAdmin(chosen) {
  const period = readPeriod(chosen);
  const [overview, chapters, requests, renewals, people, waiting] = await Promise.all([
    stats.overview({}, period), model.chapters(period), changeRequests.waiting(), model.renewals(), model.people(), model.waiting(),
  ]);
  return { period, periods, overview, chapters, requests, renewals, people, waiting };
}
