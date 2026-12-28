import * as service from './auth.service.js';

export async function signIn(req, res) {
  res.json(await service.signIn(req.data));
}

export async function forgot(req, res) {
  res.json({ message: await service.forgot(req.data) });
}

export async function invitation(req, res) {
  res.json(await service.invitation(String(req.query.key ?? '')));
}

export async function choosePassword(req, res) {
  res.json(await service.choosePassword(req.data));
}

export async function changePassword(req, res) {
  res.json(await service.changePassword(req.member, req.data));
}

export async function setupIsOpen(req, res) {
  await service.setupIsOpen();
  res.json({ open: true });
}

export async function setUp(req, res) {
  res.status(201).json(await service.setUp(req.data));
}
