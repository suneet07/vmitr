import { Check } from '@phosphor-icons/react/dist/ssr';

export default function Checks({ items }) {
  return <ul>{items.map(item => <li key={item}><Check className="icon" />{item}</li>)}</ul>;
}
