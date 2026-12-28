import * as model from './stats.model.js';

const kinds = ['new', 'repeat', 'introduction'];

/* A group's total is only given out once three members have entered business, so nobody's amount can be worked out from it.
   The split by kind needs three members in every used kind, because one hidden kind could be found by subtraction. */
export async function business(who, range) {
  const row = await model.business(who, range);
  const hidden = !who.member && (row.people < 3 || (who.chapters && await model.hasSmallGroup(who.chapters, range)));
  if (hidden) return { open: false, split: false, kinds };
  const split = Boolean(who.member) || (!who.chapters && kinds.every(kind => row[`${kind}_people`] === 0 || row[`${kind}_people`] >= 3));
  const amounts = split ? Object.fromEntries(kinds.map(kind => [kind, row[kind]])) : {};
  return { open: true, split, kinds, total: row.total, ...amounts };
}

/* The numbers on the home page of the member, chapter and admin areas, beside those of the time before */
export async function overview(who, period) {
  const { before } = period;
  const compared = run => (before ? run(who, before) : null);
  const [steps, stepsBefore, now, earlier, months, meets, meetsBefore, came, cameBefore, guests] = await Promise.all([
    model.referralSteps(who, period), compared(model.referralSteps),
    business(who, period), compared(business),
    model.attendanceByMonth(who),
    model.oneToOnes(who, period), compared(model.oneToOnes),
    model.visitors(who, period), compared(model.visitors),
    who.member ? null : model.visitorSteps(who, period),
  ]);
  return { steps, stepsBefore, business: now, earlier, months, meets, meetsBefore, came, cameBefore, guests };
}
