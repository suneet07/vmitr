import { requireChapterMember, requireLeader } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './mentoring.controller.js';
import * as rules from './mentoring.validation.js';

/* /mentoring */
export const member = createRouter();
member.put('/:id', requireChapterMember, validate(rules.ticks), controller.tick);

/* /chapters/:slug/mentoring */
export const chapter = createRouter();
chapter.use(requireLeader('joining'));
chapter.get('/', controller.ofChapter);
chapter.post('/', validate(rules.pair), controller.start);
chapter.delete('/:id', controller.stop);
