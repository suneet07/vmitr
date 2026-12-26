import { scoreParts } from './score-parts.js';
import * as service from './scores.service.js';

export async function list(req, res) {
  res.json({ chapter: req.chapter, parts: scoreParts, rows: await service.ofChapter(req.chapter.id) });
}
