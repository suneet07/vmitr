import { choice, link, text } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';

/* What can be uploaded. The type comes from this list, never from the browser. */
const types = {
  pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain; charset=utf-8', csv: 'text/csv; charset=utf-8',
};
const largest = 2.5 * 1024 * 1024;

function file(body) {
  if (!body.file?.content) return null;
  const name = String(body.file.name ?? '').replace(/[^\p{L}\p{N} ._()-]/gu, '').trim().slice(-120);
  const type = types[name.split('.').at(-1).toLowerCase()];
  if (!type || !name.includes('.')) throw new Invalid('Please choose a PDF, picture, Word, Excel, PowerPoint or text file.');
  const data = Buffer.from(String(body.file.content), 'base64');
  if (!data.length || data.length > largest) throw new Invalid('Please choose a file of up to 2.5 MB, or add a link to it instead.');
  return { file_name: name, file_type: type, file_data: data };
}

export function item(body) {
  const values = {
    title: text(body, 'title', 'the title', { max: 150 }),
    about: text(body, 'about', 'the description', { max: 500, optional: true }),
    audience: choice(body, 'audience', 'who can see it', ['everyone', 'leaders']),
    link: link(body, 'link', 'the link'),
  };
  const upload = file(body);
  if (Boolean(upload) === Boolean(values.link)) throw new Invalid('Please add either a file or a link.');
  return { ...values, ...upload };
}
