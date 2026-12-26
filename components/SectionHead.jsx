/* A section heading that runs across the page, with something useful at its right end */
export default function SectionHead({ title, wrap = false, children }) {
  return <div className={wrap ? 'head wrap' : 'head'}><h2>{title}</h2>{children}</div>;
}
