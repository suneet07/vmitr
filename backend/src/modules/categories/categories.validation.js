import { text, yes } from '../../utils/checks.js';

const names = body => ({
  name: text(body, 'name', 'the category name', { max: 80 }),
  family: text(body, 'family', 'the related group', { max: 60, optional: true }),
});

export const create = names;
export const update = body => ({ ...names(body), active: yes(body, 'active') });
