import * as service from './analytics.service.js';

export async function show(req, res) {
  res.json(await service.overview());
}
