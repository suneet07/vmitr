import Link from 'next/link';
import { moveReferral } from '../../actions/member';
import { AutoSave } from '@/components/app/Auto';
import { Card, Empty, News, PageHead, Reach, Tabs, Tag } from '@/components/app/Bits';
import { requireChapterMember } from '@/lib/app/auth';
import { sql } from '@/lib/app/db';
import { day, heat, phoneText, referralStatus } from '@/lib/app/format';

export const metadata = { title: 'Referrals' };

export default async function Referrals({ searchParams }) {
  const me = await requireChapterMember();
  const { view, done } = await searchParams;
  const given = view === 'given';
  const rows = await sql`
    select r.*, m.name as other from referrals r join members m on m.id = ${given ? sql`r.receiver_id` : sql`r.giver_id`}
    where ${given ? sql`r.giver_id` : sql`r.receiver_id`} = ${me.id}
    order by ${given ? sql`` : sql`(r.status in ('new', 'no_reply')) desc,`} r.given_on desc, r.status_at desc limit 200`;
  return (
    <>
      <PageHead title="Referrals"><Link className="btn" href="/dashboard/add/referral">Give a referral</Link></PageHead>
      <News done={done} />
      <Tabs items={[{ href: '/dashboard/referrals', label: 'Given to you', on: !given }, { href: '/dashboard/referrals?view=given', label: 'Given by you', on: given }]} />
      <Card>
        {rows.length ? (
          <ul className="list">
            {rows.map(row => (
              <li key={row.id}>
                <div className="who">
                  <h3>{row.contact_name}</h3>
                  <p>{given ? 'For' : 'From'} {row.other} on {day(row.given_on)} · {heat[row.heat]}{row.own_need && ` · ${given ? 'Your own need' : 'Needs it personally'}`}</p>
                  {row.note && <p>{row.note}</p>}
                  {row.introduced && <p>Already done: {row.introduced}</p>}
                  {!given && <p>{[row.contact_phone && phoneText(row.contact_phone), row.contact_email].filter(Boolean).join(' · ')}</p>}
                </div>
                {given ? (
                  <>
                    <Tag kind={row.status}>{referralStatus[row.status]}</Tag>
                    {row.status === 'new' && !row.meeting_id && <Link className="btn plain small" href={`/dashboard/add/referral?id=${row.id}`}>Change</Link>}
                  </>
                ) : (
                  <>
                    <Reach phone={row.contact_phone} name={row.contact_name} text={`Hello ${row.contact_name}, I am ${me.name}${me.company ? ` from ${me.company}` : ''}. ${row.other} gave me your number.`} />
                    <AutoSave action={moveReferral} name="status" value={row.status} options={referralStatus} hidden={{ id: row.id }} label={`Status of ${row.contact_name}`} />
                    {row.status === 'won' && <Link className="btn plain small" href={`/dashboard/add/business?referral=${row.id}`}>Record business</Link>}
                  </>
                )}
              </li>
            ))}
          </ul>
        ) : given
          ? <Empty href="/dashboard/add/referral" label="Give your first referral">You have not given a referral yet.</Empty>
          : <Empty href="/dashboard/profile" label="Describe your ideal referral">No one has given you a referral yet. Members refer more when they know who you are looking for.</Empty>}
      </Card>
    </>
  );
}
