/* 'any' means any job in the chapter. The chapter head and Vmitr admins can do every job.
   The backend decides with this; the website uses it only to leave out buttons that would be refused. */
export const holds = (member, job) =>
  member.is_admin || member.jobs.includes('head') || (job === 'any' ? member.jobs.length > 0 : member.jobs.includes(job));
