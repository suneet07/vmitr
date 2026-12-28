import { createRouter } from '../../utils/router.js';
import * as controller from './images.controller.js';

const router = createRouter();
router.get('/:id', controller.show);

export default router;
