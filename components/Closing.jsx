import Light from './Light';

/* The dark panel that ends most pages */
export default function Closing({ title, text, photo, children }) {
  return (
    <section className="closing">
      <Light low />
      <div><h2>{title}</h2><p>{text}</p>{children}</div>
      {photo}
    </section>
  );
}
