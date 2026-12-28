import * as service from './learning.service.js';

export async function list(req, res) {
  res.json(await service.overview(req.member));
}

export async function create(req, res) {
  await service.create(req.member, req.data);
  res.status(201).json({ message: 'Added.' });
}

export async function remove(req, res) {
  await service.remove(req.member, req.params.id);
  res.status(204).end();
}
