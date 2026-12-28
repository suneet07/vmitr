import { text } from '../../utils/checks.js';

export const region = body => ({ name: text(body, 'name', 'the name of the region', { max: 80 }) });
