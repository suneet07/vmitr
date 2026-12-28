import { sql } from '../../config/database.js';

/* A person's state in a group: 'in', 'invited' by the owner, or 'asked' to join */
export const list = memberId => sql`
  select g.*, x.state, (select count(*)::int from group_members where group_id = g.id and state = 'in') as people,
    (select max(at) from posts where group_id = g.id) as last
  from groups g left join group_members x on x.group_id = g.id and x.member_id = ${memberId}
  order by (x.state = 'invited') desc nulls last, (x.state = 'in') desc nulls last, last desc nulls last, g.name`;

export const find = async (id, memberId) => (await sql`
  select g.*, x.state, coalesce(x.is_owner, false) as mine
  from groups g left join group_members x on x.group_id = g.id and x.member_id = ${memberId} where g.id = ${id}`)[0];

export const posts = id => sql`
  select p.*, m.name, m.photo_id from posts p join members m on m.id = p.member_id
  where p.group_id = ${id} order by p.at desc limit 100`;

export const people = id => sql`
  select m.id, m.name, x.state, x.is_owner from group_members x join members m on m.id = x.member_id
  where x.group_id = ${id} and m.status = 'active' order by x.is_owner desc, x.state, m.name`;

export const outsiders = id => sql`
  select m.id, m.name, c.name as chapter from members m left join chapters c on c.id = m.chapter_id
  where m.status = 'active' and not exists (select from group_members where group_id = ${id} and member_id = m.id) order by m.name`;

export const insert = async (values, db) => (await db`insert into groups ${db(values)} returning id`)[0];
export const insertOwner = (id, memberId, db) => db`
  insert into group_members ${db({ group_id: id, member_id: memberId, state: 'in', is_owner: true })}`;
export const update = (id, values) => sql`update groups set ${sql(values)} where id = ${id}`;
export const remove = id => sql`delete from groups where id = ${id}`;

/* An invited person joins at once; a closed group asks its owner first */
export const join = (group, memberId) => sql`
  insert into group_members ${sql({ group_id: group.id, member_id: memberId, state: group.is_open ? 'in' : 'asked' })}
  on conflict (group_id, member_id) do update set state = 'in' where group_members.state = 'invited'`;

/* Inviting someone who already asked lets them in */
export const invite = (id, memberId) => sql`
  insert into group_members ${sql({ group_id: id, member_id: memberId, state: 'invited' })}
  on conflict (group_id, member_id) do update set state = 'in' where group_members.state = 'asked'`;

export const accept = (id, memberId) => sql`
  update group_members set state = 'in' where group_id = ${id} and member_id = ${memberId}`;

/* The owner cannot leave or be removed */
export const removePerson = async (id, memberId) => (await sql`
  delete from group_members where group_id = ${id} and member_id = ${memberId} and not is_owner returning group_id`)[0];

export const insertPost = values => sql`insert into posts ${sql(values)}`;

/* A post can be removed by its writer, the group's owner or an admin */
export const removePost = (id, me) => sql`
  delete from posts p where id = ${id} and (member_id = ${me.id} or ${me.is_admin} or exists (
    select from group_members where group_id = p.group_id and member_id = ${me.id} and is_owner))`;
