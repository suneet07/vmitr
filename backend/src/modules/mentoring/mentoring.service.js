import { record } from '../activity/activity.service.js';
import { tell } from '../emails/emails.service.js';
import { memberOf } from '../members/members.service.js';
import * as model from './mentoring.model.js';
import { weeks } from './weeks.js';

export const forMember = async me => ({ pairs: await model.unfinishedFor(me.id), weeks });

export const tick = (me, id, done) => model.tick(id, me.id, done);

export async function ofChapter(chapter) {
  const [rows, people] = await Promise.all([model.ofChapter(chapter.id), model.people(chapter.id)]);
  return { rows, people, weeks };
}

export async function start(me, chapter, chosen) {
  const mentee = await memberOf(chapter, chosen.mentee);
  const mentor = await memberOf(chapter, chosen.mentor);
  await model.save(chapter.id, mentee.id, mentor.id);
  for (const [person, other] of [[mentee, mentor], [mentor, mentee]]) {
    const values = { name: person.name, mentor: other.name, week: 1, task: weeks[0] };
    await tell('mentoring', person.email, values, { href: '/dashboard/meetings', once: `mentoring:${mentee.id}:${person.id}:1` });
  }
  await record(me, `Made ${mentor.name} the mentor of ${mentee.name}`, chapter.id);
}

export const stop = (chapter, id) => model.remove(id, chapter.id);
