/* Checks the request's body before the controller runs. `rules` returns the clean values, which end up in req.data,
   or throws an Invalid error with words for the person. */
export const validate = rules => (req, res, next) => {
  req.data = rules(req.body ?? {});
  next();
};
