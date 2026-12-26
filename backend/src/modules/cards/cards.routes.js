import { createRouter } from '../../utils/router.js';
import * as controller from './cards.controller.js';

const router = createRouter();
router.get('/:code', controller.show);
router.get('/:code/contact', controller.contact);

export default router;
