import * as service from './testimonials.service.js';

export async function list(req, res) {
  res.json(await service.overview(req.member, req.query.view));
}

export async function ask(req, res) {
  const other = await service.ask(req.member, req.data.member);
  res.status(201).json({ message: `${other.name} will see your request.` });
}

export async function write(req, res) {
  const other = await service.write(req.member, req.data);
  res.status(201).json({ message: `Saved on ${other.name}’s page.` });
}

export async function show(req, res) {
  await service.show(req.member, req.params.id, req.data.shown);
  res.status(204).end();
}

export async function remove(req, res) {
  await service.remove(req.member, req.params.id);
  res.status(204).end();
}
