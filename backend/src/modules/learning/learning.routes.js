import { requireChapterMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './learning.controller.js';
import * as rules from './learning.validation.js';

const router = createRouter();
router.use(requireChapterMember);
router.get('/', controller.list);
router.post('/', validate(rules.learning), controller.create);
router.delete('/:id', controller.remove);

export default router;
