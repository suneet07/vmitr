import { requireMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './feedback.controller.js';
import * as rules from './feedback.validation.js';

const router = createRouter();
router.post('/', requireMember, validate(rules.feedback), controller.create);

export default router;
