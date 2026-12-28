import { jobNames } from '../../../../shared/format.js';
import { choice, id } from '../../utils/checks.js';

export const place = body => ({
  member: id(body, 'member', 'a member'),
  job: choice(body, 'job', 'a job from the list', Object.keys(jobNames)),
});
