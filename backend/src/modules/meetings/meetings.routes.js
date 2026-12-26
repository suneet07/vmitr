import { requireChapterMember, requireLeader } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './meetings.controller.js';
import * as rules from './meetings.validation.js';

/* /meetings */
export const member = createRouter();
member.use(requireChapterMember);
member.get('/', controller.forMember);
member.put('/:id/substitute', validate(rules.substitute), controller.nameSubstitute);
member.delete('/:id/substitute', controller.removeSubstitute);

/* /chapters/:slug/meetings */
export const chapter = createRouter();
chapter.get('/', requireLeader(), controller.list);
chapter.get('/:id', requireLeader(), controller.show);
chapter.get('/:id/presentation', requireLeader(), controller.presentation);
chapter.put('/:id/draft', requireLeader('meetings'), validate(rules.attendance), controller.saveDraft);
chapter.post('/:id/submit', requireLeader('meetings'), validate(rules.attendance), controller.submit);
chapter.post('/:id/holiday', requireLeader('meetings'), validate(rules.notes), controller.markHoliday);
chapter.post('/:id/reopen', requireLeader('head'), controller.reopen);
chapter.post('/:id/summary', requireLeader('meetings'), controller.emailSummary);
