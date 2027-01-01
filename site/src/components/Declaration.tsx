import { ZapGlyph } from '@crewlethq/icons/glyphs';
import { Tag } from '@crewlethq/ui/Tag';
import { href } from '../app/router';
import { docRoute } from '../data/docs';
import { baseOf, saysAccess, siblingsOf, type App } from '../data/hub';
import { IntegrationChip } from './Integration';
import { Label, LabelRow } from './Label';
import './declaration.css';

/** How many events the label names before it leads to the rest. */
const WAKES = 5;

/**
 * What one integration says of itself, always in this order: what agents can do, what they sign in as, what you need, what wakes them,
 * what they may be allowed, which hosts it talks to, and its package. A row the data has nothing for is left out.
 */
export function Declaration({ app }: { app: App }) {
  const said = app.words, access = app.access, siblings = siblingsOf(app), base = baseOf(app);
  const roles = access?.by === 'vendor';
  return (
    <Label name={`About the ${app.title} integration`}>
      {(said || app.tools.length > 0) && (
        <LabelRow term="What agents can do">
          {said?.can}
          {app.tools.length > 0 && <p className={said && 'dc-more'}><a href={href(docRoute(app, 'tools'))}>{app.tools.length === 1 ? 'See the tool' : `See all ${app.tools.length} tools`}</a></p>}
        </LabelRow>
      )}
      {said && <LabelRow term="How they sign in">{said.use}</LabelRow>}
      {said && <LabelRow term="What you need">{said.need}</LabelRow>}
      <LabelRow term="What triggers them">
        {app.wakes.length === 0 ? <span className="dc-none">Nothing. They use it when you ask them to.</span> : (
          <ul className="dc-wakes">
            {app.wakes.slice(0, WAKES).map((w) => <li key={w.did}><ZapGlyph size={14} aria-hidden="true" />{w.did}</li>)}
            {app.wakes.length > WAKES && <li className="dc-more"><a href={href(docRoute(app, 'events'))}>See all {app.wakes.length} events</a></li>}
          </ul>
        )}
      </LabelRow>
      {saysAccess(access) && (
        <LabelRow term="Access you can give" id="access">
          {roles && <p>Any role from your {app.title}</p>}
          {access.levels.length > 0 && <dl className="dc-levels">{access.levels.map((l) => <div key={l.label}><dt>{l.label}</dt><dd>{l.note}</dd></div>)}</dl>}
          {access.permissions.length > 0 && <ul className="dc-perms">{access.permissions.map((p) => <li key={p.label}><Tag>{p.label}{p.only && ` (${p.only} only)`}</Tag></li>)}</ul>}
          {access.scope && <p className={roles || access.levels.length + access.permissions.length > 0 ? 'dc-more' : undefined}>You can limit an agent to specific {access.scope.label.toLowerCase()}.</p>}
        </LabelRow>
      )}
      {app.hosts.length > 0 && (
        <LabelRow term="Connects only to" id="hosts">
          <ul className="dc-hosts">{app.hosts.map((h) => <li key={h} className="t-mono">{h}</li>)}</ul>
        </LabelRow>
      )}
      {(siblings.length > 0 || app.base) && (
        <LabelRow term="In the same package" id="package">
          {app.base && <p className="dc-first">Connect {base ? <IntegrationChip app={base} /> : <strong>{app.base}</strong>} first.</p>}
          <div className="dc-chips">{siblings.filter((s) => s !== base).map((s) => <IntegrationChip key={s.id} app={s} />)}</div>
        </LabelRow>
      )}
    </Label>
  );
}
