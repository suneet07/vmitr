import * as service from './dashboards.service.js';

export async function forMember(req, res) {
  res.json(await service.forMember(req.member, req.query.period));
}

export async function forChapter(req, res) {
  res.json({ chapter: req.chapter, ...await service.forChapter(req.chapter, req.query.period) });
}

export async function forAdmin(req, res) {
  res.json(await service.forAdmin(req.query.period));
}
