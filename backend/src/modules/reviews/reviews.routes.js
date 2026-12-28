import { requireLeader } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './reviews.controller.js';
import * as rules from './reviews.validation.js';

const router = createRouter();
router.use(requireLeader('head'));
router.get('/', controller.show);
router.put('/', validate(rules.review), controller.save);

export default router;
