import * as changeRequests from '../change-requests/change-requests.service.js';
import * as service from './profile.service.js';

export async function me(req, res) {
  const { auth_id: _, ...member } = req.member;
  res.json({ ...member, looks_after: await service.looksAfter(req.member) });
}

export async function counts(req, res) {
  res.json(await service.counts(req.member));
}

export async function options(req, res) {
  res.json(await service.options(req.member));
}

export async function save(req, res) {
  await service.save(req.member, req.data);
  res.json({ message: 'Your profile is saved.' });
}

export async function saveCard(req, res) {
  await service.saveCard(req.member, req.data);
  res.json({ message: 'Saved.' });
}

export async function savePicture(req, res) {
  await service.savePicture(req.member, req.params.which, req.body);
  res.json({ message: 'Saved.' });
}

export async function addToGallery(req, res) {
  await service.addToGallery(req.member, req.body);
  res.status(201).json({ message: 'Added.' });
}

export async function removeFromGallery(req, res) {
  await service.removeFromGallery(req.member, req.params.id);
  res.status(204).end();
}

export async function askForChange(req, res) {
  await changeRequests.ask(req.member, req.data);
  res.status(201).json({ message: 'Sent to Vmitr. You will see the change here once it is approved.' });
}
