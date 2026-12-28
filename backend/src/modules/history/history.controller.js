import { today } from '../../../../shared/format.js';
import { sendExcel } from '../../utils/excel.js';
import * as service from './history.service.js';

export async function show(req, res) {
  res.json(await service.overview(req.member));
}

export async function download(req, res) {
  await sendExcel(res, `my-activity-${today()}`, await service.weekByWeek(req.member, 104));
}
