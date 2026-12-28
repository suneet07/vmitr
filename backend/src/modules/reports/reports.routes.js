import { requireLeader } from '../../middleware/auth.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './reports.controller.js';

const router = createRouter();
router.use(requireLeader('meetings'));
router.get('/', controller.show);
router.get('/download', controller.download);

export default router;
