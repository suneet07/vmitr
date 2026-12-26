import { AutoOpen } from './Auto';
import { Card, Change } from './Bits';
import { Bars, Steps, Weeks, Year } from './Charts';
import { businessKind, number, rupees } from '@/lib/app/format';
import { attendanceByMonth, businessTotals, oneToOneCount, periods, referralSteps, visitorCount, visitorSteps, weekly } from '@/lib/app/stats';

export const PeriodPick = ({ base, period }) => <AutoOpen label="Period" value={`${base}?period=${period.key}`} options={Object.entries(periods).map(([key, label]) => ({ href: `${base}?period=${key}`, label }))} />;

/* The charts shared by the member, chapter and admin home pages. `who` decides whose numbers they show;
   `next` is the coloured card with one plain next step. */
export default async function Overview({ who, period, next, titles = {} }) {
  const group = !who.member;
  const before = period.before;
  const [steps, business, earlier, months, meets, meetsBefore, meetWeeks, came, cameBefore, cameWeeks, guests] = await Promise.all([
    referralSteps(who, period), businessTotals(who, period), businessTotals(who, before), attendanceByMonth(who),
    oneToOneCount(who, period), oneToOneCount(who, before), weekly('one-to-ones', who),
    visitorCount(who, period), visitorCount(who, before), weekly('visitors', who),
    group ? visitorSteps(who, period) : null,
  ]);

  return (
    <div className="grid">
      <Card className="w8" title={titles.referrals ?? 'Referrals you gave'}>
        <Steps steps={[{ label: 'Given', value: steps.given }, { label: 'Contacted', value: steps.contacted }, { label: 'In talks', value: steps.talking }, { label: 'Won', value: steps.won }]} />
      </Card>
      <Card className="w4" title="Business received">
        {business.open ? (
          <>
            <p className="big">{rupees(business.total)}</p>
            {earlier?.open && <Change now={business.total} before={earlier.total} label={before.label} />}
            {business.split ? <Bars rows={business.kinds.map(kind => ({ label: businessKind[kind], value: business[kind], text: rupees(business[kind]) }))} /> : <p className="quiet" style={{ marginTop: 14 }}>The split by kind appears once three members have entered each kind.</p>}
          </>
        ) : (
          <p className="quiet">{business.entries ? 'The total appears once three members have entered business, so nobody’s amount can be worked out.' : 'No business has been entered for this period yet.'}</p>
        )}
      </Card>
      <Card className="w4" title="Attendance, last 12 months"><Year months={months} /></Card>
      <div className="stack w4">
        <Card title="One-to-ones"><div className="count"><p className="big">{number(meets)}</p><Weeks weeks={meetWeeks} one="one-to-one" /><Change now={meets} before={meetsBefore} label={before?.label} /></div></Card>
        <Card title={titles.visitors ?? 'Visitors you brought'}><div className="count"><p className="big">{number(came)}</p><Weeks weeks={cameWeeks} one="visitor" /><Change now={came} before={cameBefore} label={before?.label} /></div></Card>
      </div>
      <section className="card next w4">{next}</section>
      {group && (
        <Card title="From visitor to member">
          <Steps steps={[{ label: 'Invited', value: guests.invited }, { label: 'Confirmed', value: guests.confirmed }, { label: 'Came', value: guests.attended }, { label: 'Joined', value: guests.joined }]} />
        </Card>
      )}
    </div>
  );
}
