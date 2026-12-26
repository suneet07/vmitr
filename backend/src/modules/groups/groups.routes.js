import { requireMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './groups.controller.js';
import * as rules from './groups.validation.js';

const router = createRouter();
router.use(requireMember);
router.get('/', controller.list);
router.post('/', validate(rules.group), controller.create);
router.delete('/posts/:id', controller.removePost);
router.get('/:id', controller.show);
router.put('/:id', validate(rules.group), controller.update);
router.delete('/:id', controller.remove);
router.post('/:id/join', controller.join);
router.post('/:id/leave', controller.leave);
router.post('/:id/posts', validate(rules.post), controller.writePost);
router.post('/:id/people/:memberId/invite', controller.invite);
router.post('/:id/people/:memberId/accept', controller.accept);
router.delete('/:id/people/:memberId', controller.removePerson);

export default router;
