import { isId } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';

export function list({ chapter, rows, save }) {
  if (!isId(chapter) || !Array.isArray(rows) || !rows.length || rows.length > 500) {
    throw new Invalid('Please choose a chapter and a list of up to 500 members.');
  }
  return { chapterId: chapter, rows, save: save === true };
}
