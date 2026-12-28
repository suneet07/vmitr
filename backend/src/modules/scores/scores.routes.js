import { requireLeader } from '../../middleware/auth.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './scores.controller.js';

const router = createRouter();
router.get('/', requireLeader(), controller.list);

export default router;
