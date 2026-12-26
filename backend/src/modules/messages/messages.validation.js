import { text } from '../../utils/checks.js';

export const message = body => ({ body: text(body, 'body', 'your message', { max: 3000 }) });
