import express, { Router } from 'express';
import * as controller from './payments.controller.js';

/* In Razorpay, add the website's address /api/razorpay as a webhook for the event payment.captured */
const router = Router();
router.post('/', express.raw({ type: () => true, limit: '1mb' }), controller.webhook);

export default router;
