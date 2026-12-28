import { addDays, money, plural, rupees, today } from '../../../../shared/format.js';
import { addYears } from '../../utils/dates.js';
import { record } from '../activity/activity.service.js';
import * as chapters from '../chapters/chapters.model.js';
import * as regions from '../regions/regions.model.js';
import * as settings from '../settings/settings.model.js';
import * as model from './fees.model.js';

/* Null means no price is set, which is not the same as a price of 0 */
export async function feeFor(chapterId, kind, years = 1) {
  const fee = await model.current(chapterId, kind, years);
  return fee?.amount ?? null;
}

/* The lengths of membership that have a price */
export async function choices(chapterId, kind) {
  const all = await Promise.all([1, 2, 3].map(async years => ({ years, amount: await feeFor(chapterId, kind, years) })));
  return all.filter(fee => fee.amount !== null);
}

/* GST is added only once an admin has entered both a GSTIN and a rate */
export async function withTax(amount) {
  const { gstin, gst_percent } = await settings.get();
  const percent = gstin && gst_percent ? Number(gst_percent) : 0;
  const gst = Math.round(amount * percent) / 100;
  return { amount, gst_percent: percent, gst, total: amount + gst };
}

export async function priceText(amount) {
  const price = await withTax(amount);
  return price.gst ? `${rupees(amount)} plus ${price.gst_percent}% GST, ${money(price.total)} in all` : rupees(amount);
}

/* A late renewal continues from the old date; after a year away it starts again today */
export const renewedUntil = (renewsOn, years) =>
  addYears(renewsOn && renewsOn > addDays(today(), -365) ? renewsOn : today(), years);

/* The renewal price for a member today, with the late fee when it applies. Null when no price is set. */
export async function renewalPrice(member, years) {
  const fee = await feeFor(member.chapter_id, 'renewal', years);
  if (fee === null) return null;
  const { late_days } = await settings.get();
  const isLate = member.renews_on && today() > addDays(member.renews_on, late_days);
  const late = isLate ? await feeFor(member.chapter_id, 'late') ?? 0 : 0;
  return { amount: fee + late, late };
}

/* For the admin's page */
export async function overview() {
  const [rules, places, areas, fees] = await Promise.all([settings.get(), chapters.all(), regions.names(), model.list()]);
  return { rules, chapters: places.map(({ id, name }) => ({ id, name })), regions: areas, fees };
}

export async function create(me, fee) {
  await model.insert(fee);
  const length = fee.kind === 'late' ? '' : ` for ${plural(fee.years, 'year')}`;
  await record(me, `Set the ${fee.kind} fee${length} to ${rupees(fee.amount)}`, fee.chapter_id);
}

export async function remove(me, id) {
  const fee = await model.remove(id);
  if (fee) await record(me, `Removed a ${fee.kind} fee of ${rupees(fee.amount)}`, fee.chapter_id);
}
