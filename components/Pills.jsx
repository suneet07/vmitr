export default function Pills({ items }) {
  return <ul className="pills">{items.map(item => <li key={item}>{item}</li>)}</ul>;
}
