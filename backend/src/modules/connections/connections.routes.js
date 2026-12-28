import { requireChapterMember, requireMember } from '../../middleware/auth.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './connections.controller.js';

const router = createRouter();
router.use(requireMember);
router.get('/', requireChapterMember, controller.list);
router.post('/:memberId', requireChapterMember, controller.ask);
router.post('/:memberId/accept', controller.accept);
router.delete('/:memberId', controller.remove);

export default router;
