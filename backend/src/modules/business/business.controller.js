import * as service from './business.service.js';

export async function list(req, res) {
  res.json(await service.list(req.member, req.query.view));
}

export async function form(req, res) {
  res.json(await service.form(req.member, req.query));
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
