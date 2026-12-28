import * as service from './settings.service.js';

export async function get(req, res) {
  res.json(await service.get());
}

export async function saveSeller(req, res) {
  await service.saveSeller(req.member, req.data);
  res.json({ message: 'Saved. Earlier invoices stay as they were.' });
}

export async function savePoints(req, res) {
  await service.savePoints(req.member, req.data);
  res.json({ message: 'Saved. Every score uses this from now on.' });
}

export async function saveRenewals(req, res) {
  await service.saveRenewals(req.member, req.data);
  res.json({ message: 'Saved.' });
}

export async function saveAgenda(req, res) {
  await service.saveAgenda(req.member, req.data);
  res.json({ message: 'Saved. The meeting presenter uses it from now on.' });
}
