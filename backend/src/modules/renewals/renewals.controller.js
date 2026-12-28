import * as service from './renewals.service.js';

export async function list(req, res) {
  res.json({ chapter: req.chapter, ...await service.list(req.chapter) });
}

export async function answer(req, res) {
  await service.answer(req.member, req.chapter, req.params.memberId, req.data);
  res.json({ message: 'Saved.' });
}
