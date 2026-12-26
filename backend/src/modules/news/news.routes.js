import { requireLeader, requireMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './news.controller.js';
import * as rules from './news.validation.js';

/* /news */
export const member = createRouter();
member.get('/', requireMember, controller.forMember);

const editor = router => {
  router.get('/', controller.list);
  router.post('/', validate(rules.news), controller.create);
  router.put('/:id', validate(rules.news), controller.update);
  router.delete('/:id', controller.remove);
  return router;
};

/* /chapters/:slug/news and /admin/news */
export const chapter = editor(createRouter().use(requireLeader('page')));
export const admin = editor(createRouter());
