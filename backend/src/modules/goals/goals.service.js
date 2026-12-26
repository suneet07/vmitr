import { goalKinds } from '../../../../shared/format.js';
import { Invalid } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as members from '../members/members.model.js';
import { memberOf } from '../members/members.service.js';
import * as model from './goals.model.js';

export async function list(chapter) {
  const [goals, people] = await Promise.all([model.ofChapter(chapter.id), members.activeIn(chapter.id)]);
  return { goals, people: people.map(({ id, name }) => ({ id, name })) };
}

export async function create(me, chapter, { each, member, values }) {
  let people = [null]; /* no member means the whole chapter */
  if (each) people = (await members.activeIn(chapter.id)).map(person => person.id);
  if (member) people = [(await memberOf(chapter, member)).id];
  if (!people.length) throw new Invalid('The chapter has no active members yet.');
  await model.insert(people.map(memberId => ({ ...values, chapter_id: chapter.id, member_id: memberId })));
  await record(me, `Set a goal: ${values.target} ${goalKinds[values.kind].toLowerCase()}${each ? ' for each member' : ''}`, chapter.id);
}

export const remove = (chapter, id) => model.remove(id, chapter.id);
