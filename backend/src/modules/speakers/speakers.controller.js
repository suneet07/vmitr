import * as service from './speakers.service.js';

export async function answer(req, res) {
  await service.answer(req.member, req.params.id, req.data);
  res.json({ message: 'Saved.' });
}

export async function plan(req, res) {
  res.json({ chapter: req.chapter, ...await service.plan(req.chapter) });
}

export async function save(req, res) {
  await service.save(req.chapter, req.params.id, req.data);
  res.json({ message: 'Saved.' });
}
