import * as service from './member-import.service.js';

export async function options(req, res) {
  res.json({ chapters: await service.openChapters() });
}

export async function run(req, res) {
  res.json(await service.run(req.member, req.data));
}
