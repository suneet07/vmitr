import { requireManager, requireOverseer } from '../../middleware/auth.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './oversight.controller.js';

/* /oversight: for the people who look after several chapters */
const router = createRouter();
router.get('/', requireOverseer, controller.overview);
router.get('/teams', requireOverseer, controller.team);
router.get('/applications', requireManager, controller.applications);
router.get('/payments', requireManager, controller.money);

export default router;
