import { today } from '../../../../shared/format.js';
import { transaction } from '../../config/database.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import * as categories from '../categories/categories.model.js';
import * as changeRequests from '../change-requests/change-requests.model.js';
import * as oversight from '../oversight/oversight.model.js';
import * as model from './profile.model.js';

export const counts = me => model.counts(me);

/* The chapters a regional manager or adviser can open, for the side panel */
export const looksAfter = me => (me.regions.length || me.advises.length ? oversight.chaptersOf(me) : []);

/* What the profile page needs besides the member's own details */
export async function options(me) {
  const [active, waiting, pictures] = await Promise.all([categories.active(), changeRequests.waitingFor(me.id), model.gallery(me.id)]);
  return { categories: active, waiting, gallery: pictures.map(({ id }) => id) };
}

export const save = (me, values) => model.update(me.id, {
  ...values, weekly_ask_on: values.weekly_ask === me.weekly_ask ? me.weekly_ask_on : today(),
});

export const saveCard = (me, values) => model.update(me.id, values);

/* The first bytes of a file say what it really is, whatever it is called */
const kinds = [['image/jpeg', 'ffd8ff'], ['image/png', '89504e470d0a1a0a'], ['image/webp', '52494646']];

function typeOf(data) {
  const type = Buffer.isBuffer(data) && kinds.find(([, start]) => data.toString('hex', 0, 8).startsWith(start))?.[0];
  if (!type) throw new Invalid('That picture could not be used. Please try a JPG or PNG.');
  return type;
}

/* The browser has already made the picture small. A new one replaces the earlier one. */
export async function savePicture(me, which, data) {
  const column = { photo: 'photo_id', logo: 'logo_id' }[which];
  if (!column) throw new NotFound();
  const type = typeOf(data);
  await transaction(async db => {
    const image = await model.insertPicture(me.id, type, data, db);
    await model.update(me.id, { [column]: image.id }, db);
    if (me[column]) await model.removePicture(me[column], db);
  });
}

/* Pictures of a member's work */
const most = 6;
export async function addToGallery(me, data) {
  if (!(await model.addToGallery(me.id, typeOf(data), data, most))) throw new Invalid(`You can show up to ${most} pictures. Remove one first.`);
}
export const removeFromGallery = (me, id) => model.removeFromGallery(id, me.id);
