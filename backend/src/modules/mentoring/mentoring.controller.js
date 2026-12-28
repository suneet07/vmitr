import * as service from './mentoring.service.js';

export async function tick(req, res) {
  await service.tick(req.member, req.params.id, req.data.weeks);
  res.json({ message: 'Saved.' });
}

export async function ofChapter(req, res) {
  res.json({ chapter: req.chapter, ...await service.ofChapter(req.chapter) });
}

export async function start(req, res) {
  await service.start(req.member, req.chapter, req.data);
  res.status(201).json({ message: 'Saved.' });
}

export async function stop(req, res) {
  await service.stop(req.chapter, req.params.id);
  res.status(204).end();
}
