import * as service from './applications.service.js';

export async function form(req, res) {
  res.json(await service.form(req.params.slug));
}

export async function apply(req, res) {
  const code = await service.apply(req.params.slug, req.data);
  res.status(201).json({ message: 'Thank you.', code });
}

export async function track(req, res) {
  res.json(await service.track(req.params.code));
}

export async function withdraw(req, res) {
  await service.withdraw(req.params.code);
  res.json({ message: 'Your application is withdrawn.' });
}

export async function listAll(req, res) {
  res.json(await service.list());
}

export async function list(req, res) {
  res.json({ chapter: req.chapter, rows: await service.list(req.chapter) });
}

export async function show(req, res) {
  res.json({ chapter: req.chapter, ...await service.show(req.chapter, req.params.id) });
}

export async function review(req, res) {
  await service.review(req.member, req.chapter, req.params.id, req.data);
  res.json({ message: 'Saved.' });
}

export async function approve(req, res) {
  res.json({ message: await service.approve(req.member, req.chapter, req.params.id, req.data) });
}

export async function erase(req, res) {
  await service.erase(req.member, req.params.id);
  res.status(204).end();
}
