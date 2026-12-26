import 'server-only';
import { sql } from './db';
import { businessKind, day, memberStatus, phoneText, planNames, visitorStatus } from './format';
import { businessTotals } from './stats';

/* Each report returns its columns and rows once; the page, the print view and the Excel file all use the same ones.
   A column is [title, type], where type is 'text' or 'number'. */
export const reports = {
  attendance: {
    title: 'Attendance',
    async run(chapter, { from, to }) {
      const rows = await sql`
        select m.name, count(*)::int as total, (count(*) filter (where a.mark = 'present'))::int as present, (count(*) filter (where a.mark = 'late'))::int as late,
          (count(*) filter (where a.mark = 'substitute'))::int as substitute, (count(*) filter (where a.mark = 'medical'))::int as medical, (count(*) filter (where a.mark = 'absent'))::int as absent
        from attendance a join meetings w on w.id = a.meeting_id join members m on m.id = a.member_id
        where w.chapter_id = ${chapter} and w.status = 'submitted' and w.held_on between ${from} and ${to} group by m.id order by m.name`;
      return { columns: [['Member', 'text'], ['Meetings', 'number'], ['Present', 'number'], ['Late', 'number'], ['Substitute', 'number'], ['Medical', 'number'], ['Absent', 'number'], ['Came or sent someone, %', 'number']], rows: rows.map(r => [r.name, r.total, r.present, r.late, r.substitute, r.medical, r.absent, Math.round(((r.present + r.late + r.substitute) / r.total) * 100)]) };
    },
  },
  activity: {
    title: 'Member activity',
    async run(chapter, { from, to }) {
      const rows = await sql`
        select m.name,
          (select count(*)::int from referrals where giver_id = m.id and given_on between ${from} and ${to}) as given,
          (select count(*)::int from referrals where giver_id = m.id and status = 'won' and given_on between ${from} and ${to}) as won,
          (select count(*)::int from referrals where receiver_id = m.id and given_on between ${from} and ${to}) as received,
          (select count(*)::int from one_to_ones where (member_id = m.id or other_id = m.id) and met_on between ${from} and ${to}) as meets,
          (select count(*)::int from visitors v join meetings w on w.id = v.meeting_id where v.invited_by = m.id and v.status in ('attended', 'joined') and w.held_on between ${from} and ${to}) as visitors
        from members m where m.chapter_id = ${chapter} and m.status = 'active' order by m.name`;
      return { columns: [['Member', 'text'], ['Referrals given', 'number'], ['Of those, won', 'number'], ['Referrals received', 'number'], ['One-to-ones', 'number'], ['Visitors who came', 'number']], rows: rows.map(r => [r.name, r.given, r.won, r.received, r.meets, r.visitors]) };
    },
  },
  business: {
    title: 'Business',
    note: 'Only totals are shown, and only when at least three members entered business, so nobody’s amount can be worked out.',
    async run(chapter, range) {
      const totals = await businessTotals({ chapter }, range);
      const rows = !totals.open ? [] : [...(totals.split ? totals.kinds.map(kind => [businessKind[kind], totals[kind]]) : []), ['Total', totals.total]];
      return { columns: [['Kind', 'text'], ['Amount in rupees', 'number']], rows };
    },
  },
  visitors: {
    title: 'Visitors',
    async run(chapter, { from, to }) {
      const rows = await sql`
        select v.*, w.held_on, m.name as host from visitors v join meetings w on w.id = v.meeting_id left join members m on m.id = v.invited_by
        where v.chapter_id = ${chapter} and w.held_on between ${from} and ${to} order by w.held_on desc, v.name`;
      return { columns: [['Meeting', 'text'], ['Visitor', 'text'], ['Business', 'text'], ['Type', 'text'], ['Phone', 'text'], ['Invited by', 'text'], ['Stage', 'text']], rows: rows.map(r => [day(r.held_on), r.name, r.company, r.business_type, phoneText(r.phone), r.host ?? '', visitorStatus[r.status]]) };
    },
  },
  members: {
    title: 'Member list',
    undated: true,
    async run(chapter) {
      const rows = await sql`
        select m.*, k.name as category from members m left join categories k on k.id = m.category_id where m.chapter_id = ${chapter} and m.status <> 'left' order by m.name`;
      return { columns: [['Member', 'text'], ['Business', 'text'], ['Category', 'text'], ['Phone', 'text'], ['Email', 'text'], ['Plan', 'text'], ['Joined', 'text'], ['Renewal', 'text'], ['Status', 'text']], rows: rows.map(r => [r.name, r.company, r.category ?? '', phoneText(r.phone), r.email, planNames[r.plan] ?? '', day(r.joined_on), day(r.renews_on), memberStatus[r.status]]) };
    },
  },
};
