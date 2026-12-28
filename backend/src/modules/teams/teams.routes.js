import { requireAbove, requireLeader } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './teams.controller.js';
import * as rules from './teams.validation.js';

/* /chapters/:slug/team: every leader sees who does what; an admin or the regional manager hands the jobs out */
const router = createRouter();
router.use(requireLeader());
router.get('/', controller.show);
router.post('/', requireAbove, validate(rules.place), controller.give);
router.delete('/', requireAbove, validate(rules.place), controller.take);

export default router;
