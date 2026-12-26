import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import Go from './Go';

export default function Button({ href, tone = 'green', icon: Icon = ArrowUpRight, children, ...rest }) {
  const inside = <>{children}{Icon && <i><Icon className="icon" /></i>}</>;
  return href
    ? <Go className={`btn ${tone}`} href={href} {...rest}>{inside}</Go>
    : <button className={`btn ${tone}`} type="submit" {...rest}>{inside}</button>;
}
