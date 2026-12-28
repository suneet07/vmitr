import * as service from './goals.service.js';

export async function list(req, res) {
  res.json({ chapter: req.chapter, ...await service.list(req.chapter) });
}

export async function create(req, res) {
  await service.create(req.member, req.chapter, req.data);
  res.status(201).json({ message: 'Goal set.' });
}

export async function remove(req, res) {
  await service.remove(req.chapter, req.params.id);
  res.status(204).end();
}
