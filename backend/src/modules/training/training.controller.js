import * as service from './training.service.js';

/* For every member */
export async function forMember(req, res) {
  res.json(await service.forMember(req.member));
}

export async function open(req, res) {
  res.json(await service.open(req.member, req.params.id));
}

export async function finishLesson(req, res) {
  await service.finishLesson(req.member, req.params.lessonId);
  res.status(204).end();
}

export async function undoLesson(req, res) {
  await service.undoLesson(req.member, req.params.lessonId);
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
  const { id } = await service.create(req.member, req.data);
  res.status(201).json({ id });
}

export async function update(req, res) {
  await service.update(req.member, req.params.id, req.data);
  res.json({ message: 'Saved.' });
}

export async function addLesson(req, res) {
  await service.addLesson(req.params.id, req.data);
  res.status(201).json({ message: 'Saved.' });
}

export async function updateLesson(req, res) {
  await service.updateLesson(req.params.id, req.params.lessonId, req.data);
  res.json({ message: 'Saved.' });
}

export async function moveLessonUp(req, res) {
  await service.moveLessonUp(req.params.id, req.params.lessonId);
  res.json({ message: 'Saved.' });
}

export async function removeLesson(req, res) {
  await service.removeLesson(req.params.id, req.params.lessonId);
  res.json({ message: 'Saved.' });
}
