import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './fees.controller.js';
import * as rules from './fees.validation.js';

const router = createRouter();
router.get('/', controller.list);
router.post('/', validate(rules.fee), controller.create);
router.delete('/:id', controller.remove);

export default router;
