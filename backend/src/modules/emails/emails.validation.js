import { isId, list, text, yes } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';

/* Files arrive as [{ name, content }], with the content in base64 */
export function mailing(body) {
  const subject = text(body, 'subject', 'the subject');
  const words = text(body, 'body', 'the message', { max: 8000 });
  const to = [...new Set(list(body, 'to'))].filter(isId);
  if (!to.length) throw new Invalid('Please tick at least one person.');
  const files = (Array.isArray(body.files) ? body.files : [])
    .map(file => ({ filename: String(file?.name ?? 'file').slice(0, 120), content: String(file?.content ?? '') }));
  const bytes = files.reduce((sum, file) => sum + (file.content.length * 3) / 4, 0);
  if (files.length > 5 || bytes > 3e6 + 10) throw new Invalid('Please attach up to 5 files, 3 MB in all.');
  return { subject, body: words, to, files };
}

export const wording = body => ({
  subject: text(body, 'subject', 'the subject', { max: 200 }),
  body: text(body, 'body', 'the text', { max: 4000 }),
  active: yes(body, 'active'),
});
