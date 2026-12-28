import { requireLeader, requireMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './library.controller.js';
import * as rules from './library.validation.js';

/* /library */
export const member = createRouter();
member.use(requireMember);
member.get('/', controller.forMember);
member.get('/:id/file', controller.download);

const manage = router => {
  router.get('/', controller.list);
  router.post('/', validate(rules.item), controller.add);
  router.delete('/:id', controller.remove);
  return router;
};

/* /chapters/:slug/library */
export const chapter = manage(createRouter().use(requireLeader('page')));

/* /admin/library */
export const admin = manage(createRouter());
