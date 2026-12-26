import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './auth.controller.js';
import * as rules from './auth.validation.js';

const router = createRouter();
router.post('/sign-in', validate(rules.signIn), controller.signIn);
router.post('/forgot', validate(rules.forgot), controller.forgot);
router.get('/invitation', controller.invitation);
router.post('/password', validate(rules.choosePassword), controller.choosePassword);
router.get('/setup', controller.setupIsOpen);
router.post('/setup', validate(rules.setUp), controller.setUp);

export default router;
