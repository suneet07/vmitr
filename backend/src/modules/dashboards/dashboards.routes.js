import { requireChapterMember, requireLeader } from '../../middleware/auth.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './dashboards.controller.js';

/* /dashboard */
export const member = createRouter();
member.get('/', requireChapterMember, controller.forMember);

/* /chapters/:slug/dashboard */
export const chapter = createRouter();
chapter.get('/', requireLeader(), controller.forChapter);

/* /admin/dashboard */
export const admin = createRouter();
admin.get('/', controller.forAdmin);
