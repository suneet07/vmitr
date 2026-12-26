import { requireLeader } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './goals.controller.js';
import * as rules from './goals.validation.js';

const router = createRouter();
router.use(requireLeader('growth'));
router.get('/', controller.list);
router.post('/', validate(rules.goal), controller.create);
router.delete('/:id', controller.remove);

export default router;
