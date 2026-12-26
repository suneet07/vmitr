import { marks } from '../../../../shared/format.js';
import { isId, phone, text } from '../../utils/checks.js';
import { Invalid } from '../../utils/errors.js';

export const notes = body => ({ notes: text(body, 'notes', 'the notes', { max: 4000, optional: true }) });

/* `attendance` is a list of { member_id, mark, substitute_name }, one for each member who has a mark */
export function attendance(body) {
  const rows = (Array.isArray(body.attendance) ? body.attendance : []).map(row => {
    if (!isId(row?.member_id) || !Object.hasOwn(marks, row.mark ?? '')) throw new Invalid('Please choose a mark from the list.');
    return {
      member_id: row.member_id,
      mark: row.mark,
      substitute_name: row.mark === 'substitute' ? text(row, 'substitute_name', 'the substitute’s name', { max: 100, optional: true }) : '',
    };
  });
  return { ...notes(body), attendance: rows };
}

export const substitute = body => ({
  mark: 'substitute',
  substitute_name: text(body, 'name', 'your substitute’s name', { max: 100 }),
  substitute_phone: phone(body, 'phone'),
});
