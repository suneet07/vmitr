import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './regions.controller.js';
import * as rules from './regions.validation.js';

/* /admin/regions */
const router = createRouter();
router.get('/', controller.list);
router.post('/', validate(rules.region), controller.create);
router.put('/:id', validate(rules.region), controller.update);
router.delete('/:id', controller.remove);

export default router;
