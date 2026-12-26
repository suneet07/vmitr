import { pageOf } from '../../utils/checks.js';
import * as service from './emails.service.js';

export async function log(req, res) {
  res.json(await service.log(pageOf(req.query)));
}

export async function mailingPage(req, res) {
  res.json(await service.mailingPage());
}

export async function sendMailing(req, res) {
  res.status(201).json({ message: await service.sendMailing(req.member, req.data) });
}

export async function wordingList(req, res) {
  res.json(await service.wordingList());
}

export async function saveWording(req, res) {
  await service.saveWording(req.member, req.params.key, req.data);
  res.json({ message: 'Saved.' });
}

export async function resetWording(req, res) {
  await service.resetWording(req.member, req.params.key);
  res.json({ message: 'Saved.' });
}
