import { record } from '../activity/activity.service.js';
import { scoreParts } from '../scores/score-parts.js';
import * as model from './settings.model.js';

export const get = async () => ({ ...(await model.get()), score_parts: scoreParts });

export async function saveSeller(me, values) {
  await model.update(values);
  await record(me, 'Changed the invoice and GST details');
}

export async function savePoints(me, points) {
  await model.updateJson('points', points);
  await record(me, 'Changed how the participation score works');
}

export async function saveRenewals(me, values) {
  await model.update(values);
  await record(me, `Renewals ${values.renewal_needs_answer ? 'now need' : 'no longer need'} the chapter’s answer first`);
}

export async function saveAgenda(me, agenda) {
  await model.updateJson('agenda', agenda);
  await record(me, 'Changed the meeting agenda');
}
