import { requireChapterMember, requireLeader, requireMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './members.controller.js';
import * as rules from './members.validation.js';

/* /members: what every member can see */
export const directory = createRouter();
directory.get('/', requireMember, controller.directory);
directory.get('/colleagues', requireChapterMember, controller.colleagues);
directory.get('/:id', requireMember, controller.profile);

/* /chapters/:slug/members */
export const chapter = createRouter();
chapter.get('/', requireLeader(), controller.forLeaders);

/* /admin/members */
export const admin = createRouter();
admin.get('/', controller.forAdmin);
admin.get('/options', controller.formOptions);
admin.post('/', validate(rules.member), controller.create);
admin.get('/:id', controller.forEditing);
admin.put('/:id', validate(rules.member), controller.update);
admin.post('/:id/invite', controller.invite);
admin.put('/:id/status', validate(rules.status), controller.setStatus);
admin.post('/:id/erase', validate(rules.erase), controller.erase);
