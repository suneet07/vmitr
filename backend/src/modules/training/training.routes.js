import { requireMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as education from '../education/education.controller.js';
import * as educationRules from '../education/education.validation.js';
import * as controller from './training.controller.js';
import * as rules from './training.validation.js';

/* /courses */
export const member = createRouter();
member.use(requireMember);
member.get('/', controller.forMember);
member.get('/:id', controller.open);
member.put('/lessons/:lessonId/done', controller.finishLesson);
member.delete('/lessons/:lessonId/done', controller.undoLesson);

/* /admin/courses */
export const admin = createRouter();
admin.get('/', controller.list);
admin.post('/', validate(rules.createCourse), controller.create);
admin.get('/:id', controller.show);
admin.put('/:id', validate(rules.updateCourse), controller.update);
admin.post('/:id/assign', validate(educationRules.everywhere), education.assignEverywhere);
admin.post('/:id/lessons', validate(rules.lesson), controller.addLesson);
admin.put('/:id/lessons/:lessonId', validate(rules.lesson), controller.updateLesson);
admin.post('/:id/lessons/:lessonId/up', controller.moveLessonUp);
admin.delete('/:id/lessons/:lessonId', controller.removeLesson);
