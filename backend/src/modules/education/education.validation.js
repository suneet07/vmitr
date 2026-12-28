import { jobNames, today } from '../../../../shared/format.js';
import { choice, date, id, isId, list, text } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';
import { learning } from '../learning/learning.validation.js';

const dueOn = body => {
  const value = date(body, 'due_on', 'finishing the course');
  if (value < today()) throw new Invalid('The date for finishing the course cannot be in the past.');
  return value;
};
const members = body => list(body, 'members').filter(isId);

export const assignment = body => ({ course: id(body, 'course', 'a course'), members: members(body), due_on: dueOn(body) });

export const everywhere = body => ({
  chapter: id(body, 'chapter', 'a chapter', { optional: true }),
  job: body.job ? choice(body, 'job', 'a job from the list', Object.keys(jobNames)) : null,
  due_on: dueOn(body),
});

export const topic = body => ({ topic: text(body, 'topic', 'the topic', { max: 300, optional: true }) });

export const hours = body => ({ ...learning(body), members: members(body) });
