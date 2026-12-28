import express from 'express';
import { requireMember } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRouter } from '../../utils/router.js';
import { changePassword } from '../auth/auth.controller.js';
import * as passwordRules from '../auth/auth.validation.js';
import * as changeRequestRules from '../change-requests/change-requests.validation.js';
import * as controller from './profile.controller.js';
import * as rules from './profile.validation.js';

const router = createRouter();
router.use(requireMember);
router.get('/', controller.me);
router.get('/counts', controller.counts);
router.get('/options', controller.options);
router.put('/', validate(rules.profile), controller.save);
router.put('/password', validate(passwordRules.changePassword), changePassword);
router.put('/card', validate(rules.card), controller.saveCard);
router.put('/pictures/:which', express.raw({ type: () => true, limit: 400_000 }), controller.savePicture);
router.post('/gallery', express.raw({ type: () => true, limit: 400_000 }), controller.addToGallery);
router.delete('/gallery/:id', controller.removeFromGallery);
router.post('/change-requests', validate(changeRequestRules.request), controller.askForChange);

export default router;
