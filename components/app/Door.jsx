/* The frame around pages people see before they are signed in */
export default function Door({ title, reading, children }) {
  return (
    <main className="door">
      <a className="brand" href="/"><img src="/img/logo.png" alt="Vmitr" width="156" height="84" /></a>
      <div className={reading ? 'card reading' : 'card'}><h1>{title}</h1>{children}</div>
    </main>
  );
}
