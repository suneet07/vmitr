export default function Points({ items }) {
  return (
    <section className={`points wrap ${items.length === 3 ? 'three' : 'two'}`} aria-label="What the chapter brings you">
      {items.map(({ icon: Icon, title, text }) => (
        <article key={title}><span className="disc"><Icon className="icon" /></span><h2>{title}</h2><p>{text}</p></article>
      ))}
    </section>
  );
}
