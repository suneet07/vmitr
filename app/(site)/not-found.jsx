import Button from '@/components/Button';
import Light from '@/components/Light';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <main id="home">
      <section className="hero sub lost" aria-label="Page not found">
        <Light low />
        <div className="plan-copy">
          <h1>We could not find that page</h1>
          <p className="intro">It may have moved. The homepage is a good place to start again.</p>
          <Button tone="white" href="/">Go to the homepage</Button>
        </div>
      </section>
    </main>
  );
}
