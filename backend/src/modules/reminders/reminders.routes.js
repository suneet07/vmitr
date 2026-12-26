import { createRouter } from '../../utils/router.js';
import * as controller from './reminders.controller.js';

const router = createRouter();
router.get('/', controller.runByTimer);

export default router;
