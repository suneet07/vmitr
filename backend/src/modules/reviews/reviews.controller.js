import * as service from './reviews.service.js';

const messages = { save: 'Saved.', close: 'Closed. Its numbers will not change any more.', open: 'Open again.' };

export async function show(req, res) {
  res.json({ chapter: req.chapter, ...await service.show(req.chapter, req.query.month) });
}

export async function save(req, res) {
  await service.save(req.member, req.chapter, req.data);
  res.json({ message: messages[req.data.step] });
}
