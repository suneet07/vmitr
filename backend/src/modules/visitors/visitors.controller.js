import * as service from './visitors.service.js';

export async function bookingPage(req, res) {
  res.json(await service.bookingPage(req.params.slug));
}

export async function book(req, res) {
  res.status(201).json({ message: await service.book(req.params.slug, req.data) });
}

export async function forMember(req, res) {
  res.json(await service.forMember(req.member));
}

export async function invite(req, res) {
  res.status(201).json(await service.invite(req.member, req.data));
}

export async function forLeaders(req, res) {
  res.json({ chapter: req.chapter, ...await service.forLeaders(req.chapter, req.query.stage) });
}

export async function add(req, res) {
  await service.add(req.member, req.chapter, req.data);
  res.status(201).json({ message: `${req.data.visitor.name} is on the list.` });
}

export async function move(req, res) {
  await service.move(req.member, req.chapter, req.params.id, req.data.status);
  res.json({ message: 'Saved' });
}
