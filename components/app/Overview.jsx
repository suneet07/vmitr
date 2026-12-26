import Link from 'next/link';
import { AutoOpen } from './Auto';
import { Card, Change } from './Bits';
import { Bars, Year } from './Charts';
import { businessKind, number, rupees } from '@/lib/app/format';
import { attendanceByMonth, businessTotals, oneToOneCount, periods, referralSteps, visitorCount, visitorSteps } from '@/lib/app/stats';

export const PeriodPick = ({ base, period }) => <AutoOpen label="Period" value={`${base}?period=${period.key}`} options={Object.entries(periods).map(([key, label]) => ({ href: `${base}?period=${key}`, label }))} />;

const Figure = ({ label, value, children }) => <section className="card figure"><h2>{label}</h2><p className="big">{value}</p>{children}</section>;

/* The home page of the member, chapter and admin areas. `who` decides whose numbers they show;
   `step` is the one plain next step: { big, text, when, href, label }. */
export default async function Overview({ who, period, step, titles = {} }) {
  const group = !who.member;
  const before = period.before;
  const [steps, stepsBefore, business, earlier, months, meets, meetsBefore, came, cameBefore, guests] = await Promise.all([
    referralSteps(who, period), referralSteps(who, before), businessTotals(who, period), businessTotals(who, before), attendanceByMonth(who),
    oneToOneCount(who, period), oneToOneCount(who, before), visitorCount(who, period), visitorCount(who, before),
    group ? visitorSteps(who, period) : null,
  ]);
  const compare = (now, then) => <Change now={now} before={then} label={before?.label} />;

  return (
    <>
      <section className="card step"><div><h2>{step.big}</h2><p>{[step.text, step.when].filter(Boolean).join(' ')}</p></div><Link className="btn" href={step.href}>{step.label}</Link></section>
      <div className="figures">
        <Figure label={titles.referrals ?? 'Referrals you gave'} value={number(steps.given)}>{compare(steps.given, stepsBefore?.given)}</Figure>
        <Figure label="Business received" value={business.open ? rupees(business.total) : '–'}>{business.open ? earlier?.open && compare(business.total, earlier.total) : <p className="change">Shown once three members have entered some</p>}</Figure>
        <Figure label="One-to-ones" value={number(meets)}>{compare(meets, meetsBefore)}</Figure>
        <Figure label={titles.visitors ?? 'Visitors you brought'} value={number(came)}>{compare(came, cameBefore)}</Figure>
      </div>
      <div className={group ? 'charts four' : 'charts'}>
        <Card title="Attendance, last 12 months"><Year months={months} /></Card>
        <Card title="What became of the referrals"><Bars rows={[{ label: 'Given', value: steps.given }, { label: 'Contacted', value: steps.contacted }, { label: 'In talks', value: steps.talking }, { label: 'Won', value: steps.won }]} /></Card>
        <Card title="Business by kind">
          {business.open && business.split
            ? <Bars rows={business.kinds.map(kind => ({ label: businessKind[kind], value: business[kind], text: rupees(business[kind]) }))} />
            : <p className="quiet">Shown once three members have entered each kind, so nobody’s amount can be worked out.</p>}
        </Card>
        {group && <Card title="From visitor to member"><Bars rows={[{ label: 'Invited', value: guests.invited }, { label: 'Confirmed', value: guests.confirmed }, { label: 'Came', value: guests.attended }, { label: 'Joined', value: guests.joined }]} /></Card>}
      </div>
    </>
  );
}
