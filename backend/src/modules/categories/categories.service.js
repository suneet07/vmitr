import { Invalid } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as model from './categories.model.js';

const nameTaken = error => {
  throw error.code === '23505' ? new Invalid('That name is already in use.') : error;
};

export const list = () => model.all();

export async function create(me, values) {
  await model.insert(values).catch(nameTaken);
  await record(me, `Added the category ${values.name}`);
}

export async function update(me, id, values) {
  await model.update(id, values).catch(nameTaken);
  await record(me, `Edited the category ${values.name}`);
}
