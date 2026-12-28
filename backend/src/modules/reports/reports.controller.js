import { sendExcel } from '../../utils/excel.js';
import * as service from './reports.service.js';

export async function show(req, res) {
  res.json({ chapter: req.chapter, ...await service.show(req.chapter, req.query) });
}

export async function download(req, res) {
  const { name, ...sheet } = await service.sheet(req.chapter, req.query);
  await sendExcel(res, name, sheet);
}
