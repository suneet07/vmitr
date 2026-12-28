import * as service from './chapters.service.js';

export async function openList(req, res) {
  res.json(await service.openList());
}

export async function publicPage(req, res) {
  res.json(await service.publicPage(req.params.slug));
}

export async function show(req, res) {
  const access = service.accessOf(req.member, req.chapter);
  const waiting = access.jobs.includes('joining') ? await service.newApplications(req.chapter) : 0;
  res.json({ chapter: req.chapter, access, new_applications: waiting });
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
  res.json(await service.forEditing(req.params.id));
}

export async function formOptions(req, res) {
  res.json({ regions: await service.regionNames() });
}

export async function create(req, res) {
  await service.create(req.member, req.data);
  res.status(201).json({ message: 'Created.' });
}

export async function update(req, res) {
  await service.update(req.member, req.params.id, req.data);
  res.json({ message: 'Saved.' });
}
