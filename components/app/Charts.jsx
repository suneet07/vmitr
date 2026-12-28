import { month, number } from '@/lib/app/format';

/* Every chart prints its main values as text; `data-tip` adds the exact value on hover or tap */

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
      <div aria-hidden="true"><span>100%</span><span>50%</span><span>0%</span></div>
      <ol>
        {months.map(item => (
          <li key={item.month} tabIndex={item.total ? 0 : undefined} data-tip={item.total ? `${month(item.month)}: ${share(item)}%` : undefined}>
            <span className="unseen">{month(item.month)}: {item.total ? `${share(item)}%` : 'no meetings'}</span>
            {item.total > 0 && <i style={{ height: `${Math.max(share(item), 2)}%` }} />}
          </li>
        ))}
      </ol>
      <p aria-hidden="true">{months.map(item => <span key={item.month}>{month(item.month)[0]}</span>)}</p>
    </div>
  );
}
