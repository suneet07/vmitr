import { requireLeader } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './renewals.controller.js';
import * as rules from './renewals.validation.js';

/* /chapters/:slug/renewals */
const router = createRouter();
router.use(requireLeader('joining'));
router.get('/', controller.list);
router.put('/:memberId', validate(rules.answer), controller.answer);

export default router;
