import { transaction } from '../../config/database.js';
import { isId } from '../../utils/checks.js';
import { Invalid, NotFound } from '../../utils/errors.js';
import * as members from '../members/members.model.js';
import { colleague } from '../members/members.service.js';
import * as referrals from '../referrals/referrals.model.js';
import * as model from './business.model.js';

const locked = 'This entry was closed with a weekly meeting, so it can no longer be changed.';

export const list = (me, view) => (view === 'thanks' ? model.thanksTo(me.id) : model.received(me.id));

/* Everything the form needs: the entry when it is being changed, the referral it came from, and the people to thank */
export async function form(me, { id, referral }) {
  const entry = id ? isId(id) && await model.findOpen(id, me.id) : null;
  if (id && !entry) throw new NotFound();
  const linked = entry?.referral_id ?? (isId(referral) ? referral : null);
  const source = linked ? await referrals.findReceived(linked, me.id) : null;
  if (linked && !source) throw new NotFound();
  const people = [...await members.colleagues(me)];
  /* An entry may thank someone who has left the chapter since */
  if (entry?.giver_id && !people.some(person => person.id === entry.giver_id)) {
    const { name, company } = await members.find(entry.giver_id);
    people.push({ id: entry.giver_id, name, company });
  }
  return { entry, source, people };
}

/* Works out who is thanked: the referral's giver, a colleague, or someone outside Vmitr */
async function thanked(me, { referral, giver, giver_name }, entryId) {
  if (referral) {
    const source = await referrals.findReceived(referral, me.id);
    if (!source) throw new Invalid('That referral was not given to you.');
    return { referral_id: referral, giver_id: source.giver_id, giver_name: '' };
  }
  if (giver) {
    const same = entryId && await model.hasGiver(entryId, me.id, giver);
    if (!same) await colleague(me, giver);
  }
  return { referral_id: null, giver_id: giver, giver_name };
}

export async function create(me, data) {
  const values = { ...data.values, ...await thanked(me, data) };
  await transaction(async db => {
    await model.insert({ ...values, chapter_id: me.chapter_id, member_id: me.id }, db);
    if (values.referral_id) await referrals.markWon(values.referral_id, db);
  });
}

export async function update(me, id, data) {
  const values = { ...data.values, ...await thanked(me, data, id) };
  if (!(await model.update(id, me.id, values))) throw new Invalid(locked);
}

export async function remove(me, id) {
  if (!(await model.remove(id, me.id))) throw new Invalid(locked);
}
