import express from 'express';
import { authenticate } from './middleware/auth.js';
import { handleErrors, notFoundHandler } from './middleware/errors.js';
import webhook from './modules/payments/webhook.routes.js';
import routes from './routes.js';

const app = express();
app.disable('x-powered-by');

/* Razorpay signs the exact bytes it sends, so its webhook reads the body before it is turned into JSON */
app.use('/api/razorpay', webhook);

app.use(express.json({ limit: '5mb' })); /* an email from an admin can carry 3 MB of files */
app.use(authenticate);
app.use('/api', routes);

app.use(notFoundHandler);
app.use(handleErrors);

export default app;
