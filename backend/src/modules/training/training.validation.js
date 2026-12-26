import { jobNames } from '../../../../shared/format.js';
import { choice, link, text, whole, yes } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';

const course = body => ({
  title: text(body, 'title', 'the title', { max: 120 }),
  about: text(body, 'about', 'the description', { max: 500, optional: true }),
  job: body.job ? choice(body, 'job', 'a job from the list', Object.keys(jobNames)) : null,
  hours: whole(body, 'hours', 'the learning hours', 1, 10),
});

export const createCourse = course;
export const updateCourse = body => ({ ...course(body), active: yes(body, 'active') });

export function lesson(body) {
  const values = {
    title: text(body, 'title', 'the title', { max: 150 }),
    body: text(body, 'body', 'the text', { max: 20000, optional: true }),
    video: link(body, 'video', 'the video link'),
  };
  if (!values.body && !values.video) throw new Invalid('Please add some text or a video link.');
  return values;
}
