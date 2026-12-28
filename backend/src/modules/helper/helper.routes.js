import { requireChapterMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './helper.controller.js';
import * as rules from './helper.validation.js';

const router = createRouter();
router.use(requireChapterMember);
router.get('/', controller.suggestions);
router.post('/questions', validate(rules.question), controller.ask);

export default router;
