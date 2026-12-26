import * as service from './feedback.service.js';

export async function create(req, res) {
  await service.create(req.member, req.data);
  res.status(201).json({ message: 'Thank you. Vmitr reads every answer.' });
}
