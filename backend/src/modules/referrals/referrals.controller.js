import * as service from './referrals.service.js';

export async function list(req, res) {
  res.json(await service.list(req.member, req.query.view));
}

export async function find(req, res) {
  res.json(await service.find(req.member, req.params.id));
}

export async function create(req, res) {
  await service.create(req.member, req.data);
  res.status(201).json({ message: 'Your referral is saved.' });
}

export async function update(req, res) {
  await service.update(req.member, req.params.id, req.data);
  res.json({ message: 'Saved.' });
}

export async function move(req, res) {
  await service.move(req.member, req.params.id, req.data.status);
  res.json({ message: 'Saved' });
}

export async function remove(req, res) {
  await service.remove(req.member, req.params.id);
  res.status(204).end();
}
