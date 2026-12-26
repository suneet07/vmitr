import { requireChapterMember, requireLeader } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './visitors.controller.js';
import * as rules from './visitors.validation.js';

/* /public/chapters/:slug/visits: no sign-in needed */
export const open = createRouter();
open.get('/', controller.bookingPage);
open.post('/', validate(rules.booking), controller.book);

/* /visitors */
export const member = createRouter();
member.use(requireChapterMember);
member.get('/', controller.forMember);
member.post('/', validate(rules.invitation), controller.invite);

/* /chapters/:slug/visitors */
export const chapter = createRouter();
chapter.get('/', requireLeader(), controller.forLeaders);
chapter.post('/', requireLeader('visitors'), validate(rules.added), controller.add);
chapter.patch('/:id/status', requireLeader('visitors'), validate(rules.status), controller.move);
