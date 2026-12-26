import * as service from './news.service.js';

/* The same handlers serve a chapter's own news and, without a chapter, the news for all of Vmitr */
const chapterOf = req => req.chapter?.id ?? null;

export async function forMember(req, res) {
  res.json(await service.forMember(req.member));
}

export async function list(req, res) {
  res.json({ chapter: req.chapter ?? null, rows: await service.list(chapterOf(req)) });
}

export async function create(req, res) {
  await service.create(req.member, chapterOf(req), req.data);
  res.status(201).json({ message: 'Saved.' });
}

export async function update(req, res) {
  await service.update(req.member, chapterOf(req), req.params.id, req.data);
  res.json({ message: 'Saved.' });
}

export async function remove(req, res) {
  await service.remove(chapterOf(req), req.params.id);
  res.json({ message: 'Saved.' });
}
