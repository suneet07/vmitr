export class AppError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/* A mistake the person can fix. The website shows its words on the form. */
export class Invalid extends AppError {
  constructor(message) { super(422, message, 'invalid'); }
}

export class Unauthorized extends AppError {
  constructor() { super(401, 'Please sign in.', 'signed_out'); }
}

export class Forbidden extends AppError {
  constructor(message = 'You do not have access to this.', code = 'forbidden') { super(403, message, code); }
}

export class NotFound extends AppError {
  constructor(message = 'We could not find that.') { super(404, message, 'not_found'); }
}
