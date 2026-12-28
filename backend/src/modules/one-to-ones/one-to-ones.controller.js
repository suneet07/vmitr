import * as service from './one-to-ones.service.js';

export async function list(req, res) {
  res.json(await service.list(req.member));
}

export async function find(req, res) {
  res.json(await service.find(req.member, req.params.id));
}

export async function create(req, res) {
  await service.create(req.member, req.data);
  res.status(201).json({ message: 'Saved.' });
}

export async function update(req, res) {
  await service.update(req.member, req.params.id, req.data);
  res.json({ message: 'Saved.' });
}

export async function remove(req, res) {
  await service.remove(req.member, req.params.id);
  res.status(204).end();
}
