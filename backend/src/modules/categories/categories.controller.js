import * as service from './categories.service.js';

export async function list(req, res) {
  res.json(await service.list());
}

export async function create(req, res) {
  await service.create(req.member, req.data);
  res.status(201).json({ message: 'Saved' });
}

export async function update(req, res) {
  await service.update(req.member, req.params.id, req.data);
  res.json({ message: 'Saved' });
}
