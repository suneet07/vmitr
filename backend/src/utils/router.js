import { Router } from 'express';
import { isId } from './checks.js';
import { NotFound } from './errors.js';

const checkId = (req, res, next, value) => next(isId(value) ? undefined : new NotFound());

/* An Express router that sees :slug from the address it is mounted on, and refuses ids that cannot exist */
export function createRouter() {
  const router = Router({ mergeParams: true });
  for (const name of ['id', 'memberId', 'lessonId']) router.param(name, checkId);
  return router;
}
