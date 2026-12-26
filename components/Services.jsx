import { services } from '@/data/home';
import Photo from './Photo';

/* On large screens this pins while the list turns and the photo changes (see lib/motion.js);
   everywhere else it is a set of cards. */
export default function Services() {
  return (
    <section className="services" id="services">
      <div className="services-stage wrap">
        <h2>We generate opportunities and business</h2>
        <div className="solutions">
          <div className="wheel">
            <p>What Vmitr brings you</p>
            <ul>{services.map(({ title }) => <li key={title}><button type="button">{title}</button></li>)}</ul>
          </div>
          <div className="slides">
            {services.map(({ title, text, photo, alt }) => (
              <article key={title} className="slide"><Photo name={photo} alt={alt} sizes="(max-width: 700px) 100vw, 850px" /><div><h3>{title}</h3><p>{text}</p></div></article>
            ))}
            <div className="bars" aria-hidden="true">{services.map(({ title }) => <i key={title}><b /></i>)}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
