import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './categories.controller.js';
import * as rules from './categories.validation.js';

const router = createRouter();
router.get('/', controller.list);
router.post('/', validate(rules.create), controller.create);
router.put('/:id', validate(rules.update), controller.update);

export default router;
