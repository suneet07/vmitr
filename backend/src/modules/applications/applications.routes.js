import { requireAbove, requireLeader } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './applications.controller.js';
import * as rules from './applications.validation.js';

/* /public/chapters/:slug/applications: no sign-in needed */
export const open = createRouter();
open.get('/', controller.form);
open.post('/', validate(rules.application), controller.apply);

/* /public/applications: the private code is the applicant's key */
export const applicant = createRouter();
applicant.get('/:code', controller.track);
applicant.post('/:code/withdraw', controller.withdraw);

/* /chapters/:slug/applications. Only Vmitr and the regional manager approve. */
export const chapter = createRouter();
chapter.use(requireLeader('joining'));
chapter.get('/', controller.list);
chapter.get('/:id', controller.show);
chapter.post('/:id/review', validate(rules.review), controller.review);
chapter.post('/:id/approve', requireAbove, validate(rules.approval), controller.approve);

/* /admin/applications */
export const admin = createRouter();
admin.get('/', controller.listAll);
admin.delete('/:id', controller.erase);
