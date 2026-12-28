import { sendExcel } from '../../utils/excel.js';
import * as service from './chapter-money.service.js';

export async function show(req, res) {
  res.json({ chapter: req.chapter, ...await service.show(req.chapter, req.query) });
}

export async function download(req, res) {
  const { name, ...sheet } = await service.sheet(req.chapter, req.query);
  await sendExcel(res, name, sheet);
}

export async function recordPayment(req, res) {
  await service.recordPayment(req.member, req.chapter, req.params.id, req.data);
  res.json({ message: 'Recorded.' });
}

export async function renew(req, res) {
  await service.renew(req.member, req.chapter, req.data);
  res.status(201).json({ message: 'Renewed. The invoice is on its way.' });
}

export async function addEntry(req, res) {
  await service.addEntry(req.member, req.chapter, req.data);
  res.status(201).json({ message: 'Added.' });
}

export async function removeEntry(req, res) {
  await service.removeEntry(req.member, req.chapter, req.params.id);
  res.status(204).end();
}
