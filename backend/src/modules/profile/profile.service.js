import { today } from '../../../../shared/format.js';
import { transaction } from '../../config/database.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import * as categories from '../categories/categories.model.js';
import * as changeRequests from '../change-requests/change-requests.model.js';
import * as model from './profile.model.js';

export const counts = me => model.counts(me);

/* What the profile page needs besides the member's own details */
export async function options(me) {
  const [active, waiting] = await Promise.all([categories.active(), changeRequests.waitingFor(me.id)]);
  return { categories: active, waiting };
}

export const save = (me, values) => model.update(me.id, {
  ...values, weekly_ask_on: values.weekly_ask === me.weekly_ask ? me.weekly_ask_on : today(),
});

export const saveCard = (me, values) => model.update(me.id, values);

/* The first bytes of a file say what it really is, whatever it is called */
const kinds = [['image/jpeg', 'ffd8ff'], ['image/png', '89504e470d0a1a0a'], ['image/webp', '52494646']];

/* The browser has already made the picture small. A new one replaces the earlier one. */
export async function savePicture(me, which, data) {
  const column = { photo: 'photo_id', logo: 'logo_id' }[which];
  if (!column) throw new NotFound();
  const type = Buffer.isBuffer(data) && kinds.find(([, start]) => data.toString('hex', 0, 8).startsWith(start))?.[0];
  if (!type) throw new Invalid('That picture could not be used. Please try a JPG or PNG.');
  await transaction(async db => {
    const image = await model.insertPicture(me.id, type, data, db);
    await model.update(me.id, { [column]: image.id }, db);
    if (me[column]) await model.removePicture(me[column], db);
  });
}
