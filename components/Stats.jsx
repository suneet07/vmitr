export default function Stats({ figures }) {
  return (
    <dl className={`stats wrap of-${figures.length}`}>
      {figures.map(({ icon: Icon, value, label }) => (
        <div key={label}><Icon className="icon" /><dd><span data-count={value}>{value}</span>+</dd><dt>{label}</dt></div>
      ))}
    </dl>
  );
}
