import { transaction } from '../../config/database.js';
import { Invalid } from '../../utils/errors.js';
import { record } from '../activity/activity.service.js';
import * as categories from '../categories/categories.model.js';
import * as members from '../members/members.model.js';
import * as model from './change-requests.model.js';

/* Vmitr checks changes to a member's name, business name and category */
export async function ask(me, { field, value }) {
  if (field === 'category' && !(await categories.isActive(value))) throw new Invalid('Please choose a category.');
  await model.save(me.id, field, value);
}

export async function answer(me, id, status) {
  try {
    await transaction(async db => {
      const request = await model.answer(id, status, db);
      if (!request) throw new Invalid('That request was already answered.');
      const member = await members.find(request.member_id, db);
      const column = request.field === 'category' ? 'category_id' : request.field;
      if (status === 'approved') await members.update(member.id, { [column]: request.value }, db);
      await record(me, `${status === 'approved' ? 'Approved' : 'Declined'} a ${request.field} change for ${member.name}`, member.chapter_id, db);
    });
  } catch (error) {
    if (error.constraint_name === 'one_member_per_category') {
      throw new Invalid('The chapter already has a member in that category. Open the member and allow an exception first.');
    }
    throw error;
  }
}
