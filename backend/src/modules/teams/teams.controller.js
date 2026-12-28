import * as service from './teams.service.js';

export async function show(req, res) {
  res.json({ chapter: req.chapter, ...await service.show(req.chapter) });
}

export async function give(req, res) {
  await service.give(req.member, req.chapter, req.data);
  res.status(201).json({ message: 'Saved. They see their new pages at once.' });
}

export async function take(req, res) {
  await service.take(req.member, req.chapter, req.data);
  res.status(204).end();
}
