import { email, text, yes } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';

const newPassword = body => {
  const value = String(body.password ?? '');
  if (value.length < 10 || value.length > 72) throw new Invalid('Please choose a password of 10 to 72 characters.');
  if (value !== body.again) throw new Invalid('The two passwords are not the same.');
  return value;
};

export const signIn = body => ({ email: email(body, 'email'), password: String(body.password ?? '') });

export const forgot = body => ({ email: email(body, 'email') });

export const choosePassword = body => ({
  key: String(body.key ?? ''), consent: yes(body, 'consent'), password: newPassword(body),
});

export const changePassword = body => ({ current: String(body.current ?? ''), password: newPassword(body) });

export const setUp = body => ({
  code: String(body.code ?? ''), name: text(body, 'name', 'your name'), email: email(body, 'email'), password: newPassword(body),
});
