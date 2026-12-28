import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './settings.controller.js';
import * as rules from './settings.validation.js';

const router = createRouter();
router.get('/', controller.get);
router.put('/seller', validate(rules.seller), controller.saveSeller);
router.put('/points', validate(rules.points), controller.savePoints);
router.put('/renewals', validate(rules.renewals), controller.saveRenewals);
router.put('/agenda', validate(rules.agenda), controller.saveAgenda);

export default router;
