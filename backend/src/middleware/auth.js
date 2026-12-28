import { isAbove, roleIn } from '../../../shared/roles.js';
import { sql } from '../config/database.js';
import { loginOf } from '../config/supabase.js';
import { Forbidden, NotFound, Unauthorized } from '../utils/errors.js';

/* Finds out who is asking, from the "Authorization: Bearer <token>" header, and puts the member in req.member (or null).
   The member is looked up on every request, so a suspended or removed member loses access at once. */
export async function authenticate(req, res, next) {
  req.member = null;
  const token = req.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  const login = token && await loginOf(token);
  if (login) {
    const [member] = await sql`
      select m.*, c.name as chapter, c.slug as chapter_slug, k.name as category,
        array(select job from jobs where member_id = m.id) as jobs,
        array(select region_id from region_managers where member_id = m.id) as regions,
        array(select chapter_id from chapter_advisers where member_id = m.id) as advises
      from members m
      left join chapters c on c.id = m.chapter_id
      left join categories k on k.id = m.category_id
      where m.auth_id = ${login} and m.status = 'active'`;
    req.member = member ?? null;
  }
  next();
}

export function requireMember(req, res, next) {
  if (!req.member) throw new Unauthorized();
  next();
}

/* A member who belongs to a chapter. Vmitr staff can be without one. */
export function requireChapterMember(req, res, next) {
  if (!req.member) throw new Unauthorized();
  if (!req.member.chapter_id) throw new Forbidden('This is only for members of a chapter.', 'no_chapter');
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.member) throw new Unauthorized();
  if (!req.member.is_admin) throw new Forbidden();
  next();
}

/* Someone who looks after chapters: an admin (all of them), a regional manager or an adviser */
export function requireOverseer(req, res, next) {
  if (!req.member) throw new Unauthorized();
  const { is_admin: isAdmin, regions, advises } = req.member;
  if (!isAdmin && !regions.length && !advises.length) throw new Forbidden();
  next();
}

/* The same without advisers, who see no payments or applications */
export function requireManager(req, res, next) {
  if (!req.member) throw new Unauthorized();
  if (!req.member.is_admin && !req.member.regions.length) throw new Forbidden();
  next();
}

/* For routes under /chapters/:slug. Lets in the people who may do the job in that chapter (see shared/roles.js),
   and puts the chapter in req.chapter and their role there in req.role. */
export const requireLeader = (job = 'any') => async (req, res, next) => {
  const { member } = req;
  if (!member) throw new Unauthorized();
  const [chapter] = await sql`select * from chapters where slug = ${req.params.slug}`;
  if (!chapter) throw new NotFound();
  const role = roleIn(member, chapter, job);
  if (!role) throw new Forbidden();
  if (role === 'adviser' && req.method !== 'GET') throw new Forbidden('You can look at this chapter, but not change it.');
  Object.assign(req, { chapter, role });
  next();
};

/* After requireLeader: only an admin or the regional manager */
export function requireAbove(req, res, next) {
  if (!isAbove(req.role)) throw new Forbidden();
  next();
}
