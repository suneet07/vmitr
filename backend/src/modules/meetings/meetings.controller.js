import * as service from './meetings.service.js';

/* For every member */
export async function forMember(req, res) {
  res.json(await service.forMember(req.member));
}

export async function nameSubstitute(req, res) {
  await service.nameSubstitute(req.member, req.params.id, req.data);
  res.json({ message: 'Your substitute is on the list.' });
}

export async function removeSubstitute(req, res) {
  await service.removeSubstitute(req.member, req.params.id);
  res.json({ message: 'Substitute removed.' });
}

/* For the leaders of a chapter */
export async function list(req, res) {
  res.json({ chapter: req.chapter, rows: await service.list(req.chapter) });
}

export async function show(req, res) {
  res.json({ chapter: req.chapter, ...await service.show(req.member, req.chapter, req.params.id) });
}

export async function presentation(req, res) {
  res.json({ chapter: req.chapter, ...await service.presentation(req.chapter, req.params.id) });
}

export async function saveDraft(req, res) {
  await service.saveDraft(req.chapter, req.params.id, req.data);
  res.json({ message: 'Draft saved.' });
}

export async function submit(req, res) {
  await service.submit(req.member, req.chapter, req.params.id, req.data);
  res.json({ message: 'Submitted and locked.' });
}

export async function markHoliday(req, res) {
  await service.markHoliday(req.member, req.chapter, req.params.id, req.data);
  res.json({ message: 'Marked as a holiday. It does not count towards attendance.' });
}

export async function reopen(req, res) {
  await service.reopen(req.member, req.chapter, req.params.id);
  res.json({ message: 'Unlocked. Submit it again when it is right.' });
}

export async function emailSummary(req, res) {
  const count = await service.emailSummary(req.member, req.chapter, req.params.id);
  res.json({ message: `The summary went to ${count} members.` });
}
