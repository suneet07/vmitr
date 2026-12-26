import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './member-import.controller.js';
import * as rules from './member-import.validation.js';

const router = createRouter();
router.get('/', controller.options);
router.post('/', validate(rules.list), controller.run);

export default router;
