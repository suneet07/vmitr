import { pageOf } from '../../utils/checks.js';
import * as service from './activity.service.js';

export async function list(req, res) {
  res.json(await service.page(pageOf(req.query)));
}
