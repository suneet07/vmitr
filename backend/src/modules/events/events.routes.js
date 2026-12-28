import { requireMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './events.controller.js';
import * as rules from './events.validation.js';

/* /events */
export const member = createRouter();
member.use(requireMember);
member.get('/', controller.forMember);
member.post('/:id/booking', controller.book);
member.delete('/:id/booking', controller.giveUp);

/* /admin/events */
export const admin = createRouter();
admin.get('/', controller.list);
admin.post('/', validate(rules.event), controller.create);
admin.get('/:id', controller.show);
admin.put('/:id', validate(rules.event), controller.update);
admin.post('/:id/cancel', controller.cancel);
admin.put('/:id/came', validate(rules.came), controller.saveCame);
