import { month, number, plural } from '@/lib/app/format';

/* Every chart prints its main values as text; `data-tip` adds the exact value on hover or tap */

/* Stepped columns, each a share of the first one */
export function Steps({ steps }) {
  const top = Math.max(...steps.map(step => step.value), 1);
  return (
    <ol className="steps">
      {steps.map(({ label, value }) => (
        <li key={label}>
          <span>{label}</span>
          <strong>{number(value)}</strong>
          <div className="column"><i style={{ height: `${(value / top) * 100}%` }} data-tip={steps[0].value ? `${Math.round((value / steps[0].value) * 100)}% of ${steps[0].label.toLowerCase()}` : undefined} tabIndex={value ? 0 : undefined} /></div>
        </li>
      ))}
    </ol>
  );
}

/* `of` on the first row sets what a full bar means */
export function Bars({ rows }) {
  const top = rows[0]?.of ?? Math.max(...rows.map(row => row.value), 1);
  return (
    <dl className="bars">
      {rows.map(({ label, value, text }) => (
        <div key={label}><dt>{label}</dt><dd>{text ?? number(value)}</dd><i><b style={{ width: `${(value / top) * 100}%` }} /></i></div>
      ))}
    </dl>
  );
}

/* Attendance over twelve months. Months without a submitted meeting stay empty. */
export function Year({ months }) {
  const share = item => Math.round((item.came / item.total) * 100);
  if (!months.some(item => item.total)) return <p className="quiet">Attendance appears here after the first submitted meeting.</p>;
  return (
    <div className="year">
      <ol>
        {months.map(item => (
          <li key={item.month} tabIndex={item.total ? 0 : undefined} data-tip={item.total ? `${month(item.month)}: ${share(item)}%` : undefined}>
            <span className="unseen">{month(item.month)}: {item.total ? `${share(item)}%` : 'no meetings'}</span>
            {item.total > 0 && <i style={{ height: `${Math.max(share(item), 2)}%` }} />}
          </li>
        ))}
      </ol>
      <p aria-hidden="true"><span>{month(months[0].month)}</span><span>{month(months[6].month)}</span><span>{month(months[11].month)}</span></p>
    </div>
  );
}

/* One dot per meeting or visitor, a column per week, up to five high */
export function Weeks({ weeks, one, many }) {
  return (
    <ol className="weeks">
      {weeks.map(({ week, count }, index) => (
        <li key={week} tabIndex={0} data-tip={`${index === weeks.length - 1 ? 'Last 7 days' : `Week of ${Number(week.slice(8))} ${month(week)}`}: ${plural(count, one, many)}`} className={count ? undefined : 'none'}>
          <span className="unseen">{plural(count, one, many)}</span>
          {Array.from({ length: Math.min(Math.max(count, 1), 5) }, (_, dot) => <i key={dot} />)}
        </li>
      ))}
    </ol>
  );
}
