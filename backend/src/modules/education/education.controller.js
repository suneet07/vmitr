import { plural } from '../../../../shared/format.js';
import * as service from './education.service.js';

export async function show(req, res) {
  res.json({ chapter: req.chapter, ...await service.show(req.chapter) });
}

export async function assign(req, res) {
  const count = await service.assignInChapter(req.member, req.chapter, req.data);
  res.status(201).json({ message: `Given to ${plural(count, 'member')}.` });
}

export async function assignEverywhere(req, res) {
  const count = await service.assignEverywhere(req.member, req.params.id, req.data);
  res.status(201).json({ message: `Given to ${plural(count, 'member')}.` });
}

export async function unassign(req, res) {
  await service.unassign(req.chapter, req.params.id);
  res.status(204).end();
}

export async function saveTopic(req, res) {
  await service.saveTopic(req.chapter, req.params.id, req.data.topic);
  res.json({ message: 'Saved.' });
}

export async function addHours(req, res) {
  await service.addHours(req.member, req.chapter, req.data);
  res.status(201).json({ message: 'Added.' });
}
