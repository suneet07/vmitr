export default function Quote({ text, name, role, className }) {
  return (
    <figure className={className}>
      <blockquote>“{text}”</blockquote>
      <figcaption><b>{name}</b>{role}</figcaption>
    </figure>
  );
}
