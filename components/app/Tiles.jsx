import Link from 'next/link';
import { Tag } from './Bits';

/* The "More" page of each area: a title, one line about it, and what is waiting there */
export default function Tiles({ items }) {
  return <div className="people">{items.filter(Boolean).map(([href, title, about, waiting]) => <Link className="card tile" key={href} href={href}><h2>{title}{waiting > 0 && <Tag kind="new">{waiting}</Tag>}</h2><p className="quiet">{about}</p></Link>)}</div>;
}
