import * as service from './groups.service.js';

export async function list(req, res) {
  res.json(await service.list(req.member));
}

export async function show(req, res) {
  res.json(await service.show(req.member, req.params.id));
}

export async function create(req, res) {
  const { id } = await service.create(req.member, req.data);
  res.status(201).json({ id });
}

export async function update(req, res) {
  await service.update(req.member, req.params.id, req.data);
  res.json({ id: req.params.id });
}

export async function remove(req, res) {
  await service.remove(req.member, req.params.id);
  res.status(204).end();
}

export async function join(req, res) {
  await service.join(req.member, req.params.id);
  res.status(204).end();
}

export async function leave(req, res) {
  await service.leave(req.member, req.params.id);
  res.status(204).end();
}

export async function invite(req, res) {
  const other = await service.invite(req.member, req.params.id, req.params.memberId);
  res.json({ message: `${other.name} is invited.` });
}

export async function accept(req, res) {
  await service.accept(req.member, req.params.id, req.params.memberId);
  res.json({ message: 'Saved.' });
}

export async function removePerson(req, res) {
  await service.removePerson(req.member, req.params.id, req.params.memberId);
  res.json({ message: 'Saved.' });
}

export async function writePost(req, res) {
  await service.writePost(req.member, req.params.id, req.data);
  res.status(201).json({ message: 'Posted.' });
}

export async function removePost(req, res) {
  await service.removePost(req.member, req.params.id);
  res.status(204).end();
}
