import { requireChapterMember, requireMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './testimonials.controller.js';
import * as rules from './testimonials.validation.js';

const router = createRouter();
router.use(requireMember);
router.get('/', requireChapterMember, controller.list);
router.post('/', validate(rules.write), controller.write);
router.post('/requests', validate(rules.ask), controller.ask);
router.patch('/:id', validate(rules.show), controller.show);
router.delete('/:id', controller.remove);

export default router;
