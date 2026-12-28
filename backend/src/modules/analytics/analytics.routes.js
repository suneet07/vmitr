import { createRouter } from '../../utils/router.js';
import * as controller from './analytics.controller.js';

const router = createRouter();
router.get('/', controller.show);

export default router;
