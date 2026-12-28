import { requireChapterMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './referrals.controller.js';
import * as rules from './referrals.validation.js';

const router = createRouter();
router.use(requireChapterMember);
router.get('/', controller.list);
router.post('/', validate(rules.referral), controller.create);
router.get('/:id', controller.find);
router.put('/:id', validate(rules.referral), controller.update);
router.patch('/:id/status', validate(rules.status), controller.move);
router.delete('/:id', controller.remove);

export default router;
