import { text } from '../../utils/checks.js';

export const question = body => ({ question: text(body, 'question', 'your question', { max: 1000 }) });
