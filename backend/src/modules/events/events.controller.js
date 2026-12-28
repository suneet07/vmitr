import { plural } from '../../../../shared/format.js';
import * as service from './events.service.js';

/* For every member */
export async function forMember(req, res) {
  res.json(await service.forMember(req.member));
}

export async function book(req, res) {
  await service.book(req.member, req.params.id);
  res.status(201).json({ message: 'Your place is booked.' });
}

export async function giveUp(req, res) {
  await service.giveUp(req.member, req.params.id);
  res.status(204).end();
}

/* For Vmitr admins */
export async function list(req, res) {
  res.json(await service.list());
}

export async function show(req, res) {
  res.json(await service.show(req.params.id));
}

export async function create(req, res) {
  await service.create(req.member, req.data);
  res.status(201).json({ message: 'Added. Members can book now.' });
}

export async function update(req, res) {
  await service.update(req.member, req.params.id, req.data);
  res.json({ message: 'Saved. People who already booked keep their price.' });
}

export async function cancel(req, res) {
  const paid = await service.cancel(req.member, req.params.id);
  const refund = paid ? ` ${plural(paid, 'person has', 'people have')} already paid, so please pay them back.` : '';
  res.json({ message: `Cancelled.${refund}` });
}

export async function saveCame(req, res) {
  await service.saveCame(req.params.id, req.data.came);
  res.json({ message: 'Saved.' });
}
