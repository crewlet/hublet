import { ArrowUpRightGlyph } from '@crewlethq/icons/glyphs';
import { ButtonLink } from '@crewlethq/ui/Button';
import { Copyable } from '@crewlethq/ui/Copyable';
import { day, shortDigest } from '../../app/format';
import { href } from '../../app/router';
import { Declaration } from '../../components/Declaration';
import { Inline, Markdown } from '../../components/Markdown';
import { Notice } from '../../components/Notice';
import { docParts } from '../../data/docs';
import { moduleOf, newestOf, routeOf, versionOf, type App } from '../../data/hub';
import { issuesOf } from '../../data/links';
import { InstallBox } from './InstallBox';
import './overview.css';

/** The guide's page "What it can't do", which the overview repeats. */
const LIMITS = 'what-it-cant-do';

/**
 * An integration's overview: the install box, then the label, then what it does not do, with the version's facts beside.
 * The data describes the newest version only, so an older version's page says which it is, says that, and leads to the newest.
 */
export function Overview({ app, version }: { app: App; version?: string }) {
  const m = moduleOf(app), v = (version && versionOf(m, version)) || newestOf(m), old = v.version !== m.version;
  // Only an app with a README of its own has its own list; a shared one speaks of the package's first app.
  const not = app.section ? undefined : docParts(app).find((p) => p.slug === LIMITS)?.body;
  return (
    <div className="ov">
      <div className="ov-main">
        {old && (
          <Notice heed action={<ButtonLink variant="secondary" size="medium" href={href(routeOf(app))}>Go to {m.version}</ButtonLink>}>
            This is an older version from {day(v.published)}. The details below are for the latest one, {m.version}.
          </Notice>
        )}
        <InstallBox module={m} version={v.version} />
        <Declaration app={app} />
        {not && <section className="ov-not" aria-labelledby="ov-not"><h2 id="ov-not" className="t-section">What it can't do</h2><Markdown source={not} /></section>}
      </div>
      <aside className="ov-side" aria-label="This version">
        <dl className="ov-facts">
          <div><dt>Version</dt><dd className="t-mono">{v.version}</dd></div>
          <div><dt>Published</dt><dd>{day(v.published)}</dd></div>
          <div><dt>License</dt><dd>{m.licence}</dd></div>
          <div><dt>Package</dt><dd className="t-mono">{m.name}</dd></div>
          <div><dt>Digest</dt><dd className="t-mono"><Copyable variant="inline" value={v.digest} display={shortDigest(v.digest)} title={v.digest} ariaLabel="Copy the full digest" /></dd></div>
        </dl>
        {m.untried && <Notice><Inline text={m.untried} /></Notice>}
        <ButtonLink variant="secondary" size="medium" href={issuesOf(m)} target="_blank" rel="noreferrer" trailingIcon={<ArrowUpRightGlyph size={14} />}>Report a problem</ButtonLink>
      </aside>
    </div>
  );
}
