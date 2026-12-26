import * as service from './messages.service.js';

export async function list(req, res) {
  res.json(await service.list(req.member));
}

export async function open(req, res) {
  res.json(await service.open(req.member, req.params.memberId));
}

export async function send(req, res) {
  await service.send(req.member, req.params.memberId, req.data);
  res.status(201).json({ message: 'Sent.' });
}
