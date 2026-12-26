import { plural } from '../../../../shared/format.js';
import { env } from '../../config/env.js';
import { Unauthorized } from '../../utils/errors.js';
import { sameSecret } from '../../utils/secrets.js';
import * as service from './reminders.service.js';

/* Called every morning by a timer, which proves itself with CRON_SECRET */
export async function runByTimer(req, res) {
  if (!env.cronSecret || !sameSecret(`Bearer ${env.cronSecret}`, req.get('authorization'))) throw new Unauthorized();
  res.json({ written: await service.runDaily() });
}

export async function runByHand(req, res) {
  const count = await service.runByHand(req.member);
  res.json({ message: count ? `Wrote ${plural(count, 'email')}.` : 'Nothing was due.' });
}
