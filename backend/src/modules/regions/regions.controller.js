import * as service from './regions.service.js';

export async function list(req, res) {
  res.json(await service.list());
}

export async function create(req, res) {
  await service.create(req.member, req.data);
  res.status(201).json({ message: 'Added. Choose its chapters under Chapters, and its manager under Members.' });
}

export async function update(req, res) {
  await service.update(req.member, req.params.id, req.data);
  res.json({ message: 'Saved.' });
}

export async function remove(req, res) {
  await service.remove(req.member, req.params.id);
  res.status(204).end();
}
