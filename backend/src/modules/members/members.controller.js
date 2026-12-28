import * as service from './members.service.js';

export async function directory(req, res) {
  res.json(await service.directory(req.query));
}

export async function colleagues(req, res) {
  res.json(await service.colleagues(req.member));
}

export async function profile(req, res) {
  res.json(await service.profile(req.member, req.params.id));
}

export async function forLeaders(req, res) {
  res.json({ chapter: req.chapter, rows: await service.forLeaders(req.chapter, req.query.show) });
}

export async function forAdmin(req, res) {
  res.json(await service.forAdmin(req.query));
}

export async function formOptions(req, res) {
  res.json(await service.formOptions());
}

export async function forEditing(req, res) {
  res.json(await service.forEditing(req.params.id));
}

export async function create(req, res) {
  const member = await service.create(req.member, req.data);
  res.status(201).json({ id: member.id });
}

export async function update(req, res) {
  await service.update(req.member, req.params.id, req.data);
  res.json({ id: req.params.id });
}

export async function invite(req, res) {
  res.json(await service.invite(req.member, req.params.id));
}

export async function setStatus(req, res) {
  res.json({ message: await service.setStatus(req.member, req.params.id, req.data.status) });
}

export async function erase(req, res) {
  await service.erase(req.member, req.params.id);
  res.status(204).end();
}
