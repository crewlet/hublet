import { Copyable } from '@crewlethq/ui/Copyable';
import { Tag } from '@crewlethq/ui/Tag';
import { day, shortDigest } from '../../app/format';
import { href } from '../../app/router';
import { TableFrame, type Column } from '../../components/TableFrame';
import { addressOf, moduleOf, routeOf, siblingsOf, type App, type Module, type Version } from '../../data/hub';
import './versions.css';

const columns = (app: App, m: Module): Column<Version>[] => [
  {
    head: 'Version', width: '168px', cell: (v) => {
      const newest = v.version === m.version;
      return <span className="vs-ver"><a className="t-mono" href={href(routeOf(app, newest ? undefined : v.version))}>{v.version}</a>{newest && <Tag>Latest</Tag>}</span>;
    },
  },
  { head: 'Published', width: '132px', cell: (v) => day(v.published) },
  { head: 'What changed', text: true, cell: (v) => v.changes.length > 0 && <ul className="vs-changes">{v.changes.map((c) => <li key={c}>{c}</li>)}</ul> },
  { head: 'Digest', width: '176px', mono: true, cell: (v) => <Copyable variant="inline" value={v.digest} display={shortDigest(v.digest)} title="Copy digest" ariaLabel={`Copy the full digest of ${v.version}`} /> },
  // As wide as the address itself, in the code face at 13px, with its control: what changed gets the rest.
  { head: 'Address', width: `${Math.ceil(addressOf(m).length * 7.85) + 60}px`, mono: true, cell: (v) => <Copyable variant="inline" value={addressOf(m, v.version)} title="Copy address" ariaLabel={`Copy the address of ${v.version}`} /> },
];

/** Every version of an integration's package, the newest first. Integrations that share a package share its versions, and the page says so. */
export function Versions({ app }: { app: App }) {
  const m = moduleOf(app), others = siblingsOf(app).length;
  return (
    <section className="vs" aria-labelledby="vs-title">
      <h2 id="vs-title" className="sr-only">Versions</h2>
      {others > 0 && <p className="t-body measure">{app.title} comes in the {m.title} package with {others === 1 ? 'one other integration' : `${others} other integrations`}. They all share these versions.</p>}
      <TableFrame wrap label={`Versions of ${app.title}`} columns={columns(app, m)} rows={m.versions} rowKey={(v) => v.version} />
    </section>
  );
}
