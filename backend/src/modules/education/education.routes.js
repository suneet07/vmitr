import { requireLeader } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './education.controller.js';
import * as rules from './education.validation.js';

/* /chapters/:slug/education. Admins give out courses to several chapters under /admin/courses/:id/assign. */
const router = createRouter();
router.use(requireLeader('learning'));
router.get('/', controller.show);
router.post('/assignments', validate(rules.assignment), controller.assign);
router.delete('/assignments/:id', controller.unassign);
router.put('/topics/:id', validate(rules.topic), controller.saveTopic);
router.post('/hours', validate(rules.hours), controller.addHours);

export default router;
