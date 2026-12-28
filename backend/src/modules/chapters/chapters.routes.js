import { requireLeader } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './chapters.controller.js';
import * as rules from './chapters.validation.js';

/* /public/chapters: no sign-in needed */
export const open = createRouter();
open.get('/', controller.openList);
open.get('/:slug', controller.publicPage);

/* /chapters/:slug */
export const leader = createRouter();
leader.get('/', requireLeader(), controller.show);
leader.get('/open-categories', requireLeader('growth'), controller.openCategories);
leader.put('/about', requireLeader('page'), validate(rules.about), controller.saveAbout);

/* /admin/chapters */
export const admin = createRouter();
admin.get('/', controller.list);
admin.post('/', validate(rules.chapter), controller.create);
admin.get('/options', controller.formOptions);
admin.get('/:id', controller.find);
admin.put('/:id', validate(rules.chapter), controller.update);
