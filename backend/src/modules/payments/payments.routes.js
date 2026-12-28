import { requireChapterMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as controller from './payments.controller.js';
import * as rules from './payments.validation.js';

/* /payments: a member's own payment, or an applicant's with their private code. The service checks whose it is. */
export const payer = createRouter();
payer.get('/:id/invoice', controller.invoice);
payer.post('/:id/order', validate(rules.code), controller.openOrder);
payer.post('/:id/confirm', validate(rules.checkout), controller.confirm);
payer.post('/:id/pretend', validate(rules.code), controller.pretend);

/* /membership */
export const membership = createRouter();
membership.use(requireChapterMember);
membership.get('/', controller.membership);
membership.post('/renewal', validate(rules.renewal), controller.askRenewal);

/* /admin/payments */
export const admin = createRouter();
admin.get('/', controller.list);
admin.get('/download', controller.download);
admin.post('/renewals', validate(rules.adminRenewal), controller.renew);
admin.post('/:id/record', validate(rules.record), controller.record);
admin.post('/:id/cancel', controller.cancel);
