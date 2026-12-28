import * as service from './change-requests.service.js';

export async function answer(req, res) {
  await service.answer(req.member, req.params.id, req.data.answer);
  res.json({ message: 'Answered' });
}
