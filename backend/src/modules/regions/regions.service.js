import { Invalid } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as model from './regions.model.js';

export const list = () => model.all();

const nameTaken = error => {
  throw error.code === '23505' ? new Invalid('That name is already in use.') : error;
};

export async function create(me, values) {
  await model.insert(values).catch(nameTaken);
  await record(me, `Added the region ${values.name}`);
}

export async function update(me, id, values) {
  if (!(await model.update(id, values).catch(nameTaken))) throw new Invalid('That region was not found.');
  await record(me, `Renamed a region to ${values.name}`);
}

export async function remove(me, id) {
  const gone = await model.remove(id);
  if (!gone) throw new Invalid('Move its chapters to another region first.');
  await record(me, `Removed the region ${gone.name}`);
}
