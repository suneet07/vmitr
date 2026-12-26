import Button from './Button';
import Checks from './Checks';
import Light from './Light';
import Points from './Points';
import Stats from './Stats';
import Tour from './Tour';
import { whatsapp } from '@/lib/site';

/* Shared layout of the Arambh and Shubarambh pages */
export default function PlanPage({ plan, title, intro, action, lead, includes, tourTitle, children }) {
  return (
    <main id="home">
      <section className="hero sub plan-hero" aria-label={plan.name}>
        <Light low />
        <div className="plan-copy">
          <p className="name">{plan.name}</p>
          <h1>{title}</h1>
          <p className="intro">{intro}</p>
          <Button tone="white" href={whatsapp(plan.message)}>{action}</Button>
        </div>
        <div className="includes card"><h2>{lead}</h2><Checks items={includes} /></div>
      </section>
      <Points items={plan.points} />
      <Tour title={tourTitle} items={plan.tour} />
      <Stats figures={plan.figures} />
      {children}
    </main>
  );
}
