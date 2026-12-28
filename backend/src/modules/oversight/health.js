/* How healthy a chapter is, from 0 to 100. Each part: its points, the result that earns them all, and how to read the result.
   A part without anything to measure yet is left out, and the others count for more. */
export const parts = {
  size: { label: 'Members', worth: 20, full: 25, advice: 'Fill the open categories, starting with those that match your members.' },
  growth: { label: 'Members gained in 6 months', worth: 15, full: 4, advice: 'Plan a visitors’ day and ask every member to bring one person.' },
  stayed: { label: 'Members who stayed, %', worth: 15, full: 90, advice: 'Call the members whose renewal is near before it is due.' },
  referrals: { label: 'Referrals per member, 3 months', worth: 20, full: 6, advice: 'Set a referral goal, and ask for more one-to-ones first.' },
  visitors: { label: 'Visitors per meeting, 3 months', worth: 10, full: 3, advice: 'Share the visit link each week, and thank those who bring guests.' },
  joined: { label: 'Visitors who joined, %', worth: 10, full: 25, advice: 'Follow up every visitor within two days.' },
  attendance: { label: 'Attendance, 3 months, %', worth: 10, full: 92, advice: 'Call members who miss two meetings, and remind them to send a substitute.' },
};

const share = (part, whole, scale = 1) => (whole ? Math.round((part / whole) * scale * 10) / 10 : null);

/* Turns one row of numbers into a score, a level and the part with the most to gain */
export function healthOf(row) {
  const values = {
    size: row.members,
    growth: row.gained - row.lost,
    stayed: share(row.still, row.before, 100),
    referrals: share(row.referrals, row.members),
    visitors: share(row.visitors, row.meetings),
    joined: share(row.joined, row.visitors_year, 100),
    attendance: share(row.came, row.marks, 100),
  };
  const measured = Object.entries(parts).filter(([key]) => values[key] !== null).map(([key, part]) => ({
    key, ...part, value: values[key], got: part.worth * Math.min(1, Math.max(0, values[key] / part.full)),
  }));
  const worth = measured.reduce((sum, part) => sum + part.worth, 0);
  const score = Math.round((measured.reduce((sum, part) => sum + part.got, 0) / worth) * 100);
  const weakest = measured.toSorted((a, b) => (b.worth - b.got) - (a.worth - a.got))[0];
  return {
    score, level: score >= 70 ? 'strong' : score >= 45 ? 'steady' : 'weak',
    parts: measured, next: weakest.got < weakest.worth ? weakest : null,
  };
}
