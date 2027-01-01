import { BookOpenGlyph } from '@crewlethq/icons/glyphs';
import { href } from '../app/router';
import { docRoute } from '../data/docs';
import { canOf, publisherOf, routeOf, type App } from '../data/hub';
import { AppMark } from './AppMark';
import './integration.css';

/** A card has room for about four lines. */
const ROOM = 120;
const short = (text: string): string => (text.length > ROOM ? `${text.slice(0, text.lastIndexOf(' ', ROOM))} …` : text);

/** An integration inside a sentence, a cell or a list of relatives: logo and name, one line, a link. */
export function IntegrationChip({ app }: { app: App }) {
  return <a className="ig-chip u-press" href={href(routeOf(app))}><AppMark app={app} bare />{app.title}</a>;
}

/** Integrations as cards, all of one height. `label` names the list where no heading does. */
export function IntegrationGrid({ of, label }: { of: App[]; label?: string }) {
  return <ul className="ig-grid" aria-label={label}>{of.map((a) => <li key={a.id}><IntegrationTile app={a} /></li>)}</ul>;
}

/** An integration as a card of a grid: the logo, beside it the name over who makes it, and under them what agents can do there. The name's link covers the card; Docs lies on top of it. */
export function IntegrationTile({ app }: { app: App }) {
  return (
    <div className="ig-tile u-press-card">
      <AppMark app={app} size={40} />
      <a className="ig-tile-name rt-cover cut" href={href(routeOf(app))}>{app.title}</a>
      <span className="ig-tile-by cut">By: {publisherOf(app).name}</span>
      <span className="ig-tile-can">{short(canOf(app))}</span>
      <a className="ig-tile-docs" href={href(docRoute(app))} aria-label={`Docs for ${app.title}`}><BookOpenGlyph size={14} aria-hidden="true" />Docs</a>
    </div>
  );
}
