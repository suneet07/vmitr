import { AppError, NotFound } from '../utils/errors.js';

export function notFoundHandler() {
  throw new NotFound();
}

/* Every error ends here. A mistake the person can fix keeps its words; anything unexpected is logged and hidden. */
export function handleErrors(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof AppError) return res.status(error.status).json({ error: error.message, code: error.code });
  /* From Express itself, such as a body that is too large or is not JSON */
  if (error.expose) return res.status(error.status).json({ error: 'The request could not be read.' });
  console.error(`${req.method} ${req.path}:`, error);
  res.status(500).json({ error: 'Something went wrong on our side. Nothing was saved. Please try again.' });
}
