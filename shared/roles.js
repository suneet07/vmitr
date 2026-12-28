/* Who may do what in a chapter. The backend decides with this; the website uses it only to leave out what would be refused.
   A member has jobs in their own chapter, `regions` they manage and chapters they advise (`advises`). */

/* 'any' means any job in the chapter. The chapter head can do every job. */
export const holds = (member, job) =>
  member.jobs.includes('head') || (job === 'any' ? member.jobs.length > 0 : member.jobs.includes(job));

/* An adviser sees everything in a chapter except its money and the people who are joining */
export const closedToAdvisers = ['money', 'joining'];

/* In what role someone may do a job in a chapter:
   'admin' or 'region' (a regional manager) can do every job, 'chapter' is a leader of the chapter itself,
   'adviser' can look but change nothing. Null means they have no access. */
export function roleIn(member, chapter, job = 'any') {
  if (member.is_admin) return 'admin';
  if (chapter.region_id && member.regions.includes(chapter.region_id)) return 'region';
  if (member.chapter_id === chapter.id && holds(member, job)) return 'chapter';
  return member.advises.includes(chapter.id) && !closedToAdvisers.includes(job) ? 'adviser' : null;
}

/* The two roles above the chapter: they approve applications and hand out the chapter's jobs */
export const isAbove = role => role === 'admin' || role === 'region';
