import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import * as reminders from '../reminders/reminders.controller.js';
import * as controller from './emails.controller.js';
import * as rules from './emails.validation.js';

export const log = createRouter();
log.get('/', controller.log);
log.post('/daily', reminders.runByHand);

export const mailings = createRouter();
mailings.get('/', controller.mailingPage);
mailings.post('/', validate(rules.mailing), controller.sendMailing);

export const wording = createRouter();
wording.get('/', controller.wordingList);
wording.put('/:key', validate(rules.wording), controller.saveWording);
wording.delete('/:key', controller.resetWording);
