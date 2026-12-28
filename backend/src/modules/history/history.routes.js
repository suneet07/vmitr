import { requireChapterMember } from '../../middleware/auth.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './history.controller.js';

const router = createRouter();
router.use(requireChapterMember);
router.get('/', controller.show);
router.get('/download', controller.download);

export default router;
