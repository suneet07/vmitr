import * as service from './connections.service.js';

export async function list(req, res) {
  res.json(await service.list(req.member));
}

export async function ask(req, res) {
  await service.ask(req.member, req.params.memberId);
  res.status(201).json({ message: 'Request sent.' });
}

export async function accept(req, res) {
  await service.accept(req.member, req.params.memberId);
  res.status(204).end();
}

export async function remove(req, res) {
  await service.remove(req.member, req.params.memberId);
  res.status(204).end();
}
