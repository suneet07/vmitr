import SectionHead from './SectionHead';
import TeamRow from './TeamRow';

export default function Team({ children }) {
  return (
    <section className="team" id="team">
      <SectionHead wrap title="Meet our team">{children}</SectionHead>
      <TeamRow />
    </section>
  );
}
