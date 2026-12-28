import { requireChapterMember, requireLeader } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './speakers.controller.js';
import * as rules from './speakers.validation.js';

/* In both, :id is the meeting */

/* /speakers */
export const member = createRouter();
member.put('/:id', requireChapterMember, validate(rules.answer), controller.answer);

/* /chapters/:slug/speakers */
export const chapter = createRouter();
chapter.use(requireLeader('growth'));
chapter.get('/', controller.plan);
chapter.put('/:id', validate(rules.speaker), controller.save);
