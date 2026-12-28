import { requireLeader } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './chapter-money.controller.js';
import * as rules from './chapter-money.validation.js';

/* /chapters/:slug/money */
const router = createRouter();
router.use(requireLeader('money'));
router.get('/', controller.show);
router.get('/download', controller.download);
router.post('/payments/:id/record', validate(rules.payment), controller.recordPayment);
router.post('/renewals', validate(rules.renewal), controller.renew);
router.post('/entries', validate(rules.entry), controller.addEntry);
router.delete('/entries/:id', controller.removeEntry);

export default router;
