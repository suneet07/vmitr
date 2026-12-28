import * as service from './oversight.service.js';

export async function overview(req, res) {
  res.json(await service.overview(req.member, req.query.period));
}

export async function team(req, res) {
  res.json(await service.team(req.member));
}

export async function applications(req, res) {
  res.json(await service.applications(req.member));
}

export async function money(req, res) {
  res.json(await service.money(req.member, req.query));
}
