import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './change-requests.controller.js';
import * as rules from './change-requests.validation.js';

const router = createRouter();
router.post('/:id/answer', validate(rules.answer), controller.answer);

export default router;
