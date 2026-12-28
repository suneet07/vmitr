import * as model from './feedback.model.js';

export const create = (me, values) => model.insert({ ...values, member_id: me.id });
