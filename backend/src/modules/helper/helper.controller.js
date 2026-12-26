import * as service from './helper.service.js';

export async function suggestions(req, res) {
  res.json(await service.suggestions(req.member));
}

export async function ask(req, res) {
  res.json({ message: await service.ask(req.member, req.data.question) });
}
