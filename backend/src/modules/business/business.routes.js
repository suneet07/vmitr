import { requireChapterMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './business.controller.js';
import * as rules from './business.validation.js';

const router = createRouter();
router.use(requireChapterMember);
router.get('/', controller.list);
router.get('/form', controller.form);
router.post('/', validate(rules.business), controller.create);
router.put('/:id', validate(rules.business), controller.update);
router.delete('/:id', controller.remove);

export default router;
