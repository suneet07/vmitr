import { holds } from '../../../shared/roles.js';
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
        array(select job from jobs where member_id = m.id) as jobs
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

/* For routes under /chapters/:slug. Lets in the people who hold the job in that chapter, and puts the chapter in req.chapter. */
export const requireLeader = (job = 'any') => async (req, res, next) => {
  const { member } = req;
  if (!member) throw new Unauthorized();
  const [chapter] = await sql`select * from chapters where slug = ${req.params.slug}`;
  if (!chapter) throw new NotFound();
  const allowed = member.is_admin || (member.chapter_id === chapter.id && holds(member, job));
  if (!allowed) throw new Forbidden();
  req.chapter = chapter;
  next();
};
