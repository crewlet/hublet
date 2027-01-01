import { BookOpenGlyph, UploadGlyph } from '@crewlethq/icons/glyphs';
import { ButtonLink } from '@crewlethq/ui/Button';
import { href } from '../../app/router';
import { useTitle } from '../../app/title';
import { AppMark } from '../../components/AppMark';
import { own } from '../../data/hub';
import { LINKS } from '../../data/links';
import { Featured } from './Featured';
import { HowItWorks } from './HowItWorks';
import './home.css';

/** The logos that stand beside the headline, from the middle outwards. */
const SIDES = [own('slack', 'github', 'aws', 'jira', 'datadog'), own('gitlab', 'cloudflare', 'digitalocean', 'google-cloud', 'google-ads')];

/** Home: the hero, eight integrations with the way to all of them, and how the parts fit. */
export function Home() {
  useTitle();
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        {SIDES.map((side, i) => <div key={i} className="hero-side" data-side={i ? 'right' : 'left'} aria-hidden="true">{side.map((a) => <AppMark key={a.id} app={a} size={40} />)}</div>)}
        <div className="hero-say">
          <h1 id="hero-title" className="t-display">Integrations for Crewlet agents</h1>
          <p className="t-lead">Connect the apps your company uses, and choose what each agent can do in them.</p>
          <div className="hero-acts">
            <ButtonLink variant="secondary" size="large" href={href('/publish')} leadingIcon={<UploadGlyph size={15} />}>Publish your own</ButtonLink>
            <ButtonLink variant="secondary" size="large" href={LINKS.docs} target="_blank" rel="noreferrer" leadingIcon={<BookOpenGlyph size={15} />}>Read the docs</ButtonLink>
          </div>
        </div>
      </section>
      <Featured />
      <HowItWorks />
    </>
  );
}
