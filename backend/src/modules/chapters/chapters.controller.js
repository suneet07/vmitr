import * as service from './chapters.service.js';

export async function openList(req, res) {
  res.json(await service.openList());
}

export async function publicPage(req, res) {
  res.json(await service.publicPage(req.params.slug));
}

export async function show(req, res) {
  res.json({ chapter: req.chapter, new_applications: await service.newApplications(req.chapter) });
}

export async function openCategories(req, res) {
  res.json({ chapter: req.chapter, rows: await service.openCategories(req.chapter) });
}

export async function saveAbout(req, res) {
  await service.saveAbout(req.member, req.chapter, req.data);
  res.json({ message: 'Saved. The public page shows it now.' });
}

export async function list(req, res) {
  res.json(await service.list());
}

export async function find(req, res) {
  res.json(await service.find(req.params.id));
}

export async function create(req, res) {
  await service.create(req.member, req.data);
  res.status(201).json({ message: 'Created.' });
}

export async function update(req, res) {
  await service.update(req.member, req.params.id, req.data);
  res.json({ message: 'Saved.' });
}
