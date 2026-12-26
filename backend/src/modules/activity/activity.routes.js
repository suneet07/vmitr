import { createRouter } from '../../utils/router.js';
import * as controller from './activity.controller.js';

const router = createRouter();
router.get('/', controller.list);

export default router;
