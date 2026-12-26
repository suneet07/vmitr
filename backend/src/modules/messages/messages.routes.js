import { requireMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './messages.controller.js';
import * as rules from './messages.validation.js';

const router = createRouter();
router.use(requireMember);
router.get('/', controller.list);
router.get('/:memberId', controller.open);
router.post('/:memberId', validate(rules.message), controller.send);

export default router;
