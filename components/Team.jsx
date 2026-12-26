import { team } from '@/data/people';
import Photo from './Photo';
import SectionHead from './SectionHead';

export default function Team({ children }) {
  return (
    <section className="team" id="team">
      <SectionHead wrap title="Meet our team">{children}</SectionHead>
      <ul>
        {team.map(({ name, role, photo }) => (
          <li key={name}><Photo name={photo} alt="" sizes="(max-width: 999px) 300px, 20vw" /><h3>{name}</h3><p>{role}</p></li>
        ))}
      </ul>
    </section>
  );
}
