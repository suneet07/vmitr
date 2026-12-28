import { addDays, goalKinds } from '../../../../shared/format.js';
import { choice, date, id, whole } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';

/* `member` is empty for the whole chapter, 'each' for the same goal for every member, or one member's id */
export function goal(body) {
  const who = String(body.member ?? '');
  const values = {
    kind: choice(body, 'kind', 'what to count', Object.keys(goalKinds)),
    target: whole(body, 'target', 'the target', 1, 10000),
    from_on: date(body, 'from_on', 'the start'),
    to_on: date(body, 'to_on', 'the end'),
  };
  if (values.to_on <= values.from_on) throw new Invalid('The end should come after the start.');
  if (values.to_on > addDays(values.from_on, 190)) throw new Invalid('A goal can run for up to six months.');
  return { each: who === 'each', member: who && who !== 'each' ? id(body, 'member', 'a member') : null, values };
}
