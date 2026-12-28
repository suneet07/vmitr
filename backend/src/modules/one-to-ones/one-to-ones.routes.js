import { requireChapterMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './one-to-ones.controller.js';
import * as rules from './one-to-ones.validation.js';

const router = createRouter();
router.use(requireChapterMember);
router.get('/', controller.list);
router.post('/', validate(rules.oneToOne), controller.create);
router.get('/:id', controller.find);
router.put('/:id', validate(rules.oneToOne), controller.update);
router.delete('/:id', controller.remove);

export default router;
