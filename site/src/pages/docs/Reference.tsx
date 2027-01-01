import type { ReactNode } from 'react';
import { href } from '../../app/router';
import { Code } from '../../components/Code';
import { Inline } from '../../components/Markdown';
import { Notice } from '../../components/Notice';
import { TableFrame, type Column } from '../../components/TableFrame';
import { docRoute, toolSlug, type DocPart } from '../../data/docs';
import type { Access, App, Setting, Tool, Wake } from '../../data/hub';
import './reference.css';

const TYPES: Record<string, string> = { text: 'Text', secret: 'Secret', url: 'URL', email: 'Email', choice: 'Choice', toggle: 'On or off', agent: 'Agent', list: 'List' };
/** A choice with more answers than this says how many there are and names none. */
const FEW = 8;

/** A setting that hangs on another one's answer is asked for only then, so it is neither needed nor left to you. */
const needed = (s: Setting): string => (s.only ? 'Sometimes' : s.optional ? 'No' : 'Yes');

/** What a setting says of itself, or nothing at all, which the table then draws as such. */
const about = (s: Setting): ReactNode => {
  const few = s.options && s.options.length <= FEW ? s.options : undefined, noted = few?.some((o) => o.note);
  // What a choice is set to beforehand is a word for machines, and its answers carry no such word.
  const preset = s.kind === 'choice' ? undefined : s.kind === 'toggle' && s.preset ? (s.preset === 'true' ? 'On' : 'Off') : s.preset;
  if (!s.hint && !s.more && !s.units && !s.options && !preset && !s.example) return undefined;
  return (
    <div className="rf-about">
      {s.hint && <p><Inline text={s.hint} /></p>}
      {s.units && <p>Leave it empty to use the {s.units}s already listed on your teams.</p>}
      {s.more && <p><Inline text={s.more} /></p>}
      {few && !noted && <p>{few.map((o) => o.label).join(', ')}</p>}
      {few && noted && <ul>{few.map((o) => <li key={o.label}><strong>{o.label}</strong>{o.note && <span>{o.note}</span>}</li>)}</ul>}
      {s.options && !few && <p>{s.options.length} to choose from</p>}
      {(preset || s.example) && (
        <dl>
          {preset && <div><dt>Default</dt><dd className={s.kind === 'toggle' ? undefined : 't-mono'}>{preset}</dd></div>}
          {s.example && <div><dt>Example</dt><dd className="t-mono">{s.example}</dd></div>}
        </dl>
      )}
    </div>
  );
};

const SETTING: Column<Setting>[] = [
  { head: 'Setting', width: '232px', cell: (s) => <span className="rf-name"><strong>{s.label ?? s.name}</strong><span className="t-mono">{s.name}</span></span> },
  { head: 'Type', width: '120px', cell: (s) => TYPES[s.kind ?? 'text'] ?? s.kind },
  { head: 'Required', width: '128px', cell: needed },
  { head: 'Description', text: true, cell: about },
];

/** The settings by whose they are: this app's own, those of what is connected before it, and those each agent has. A lone group needs no head. */
function Settings({ app }: { app: App }) {
  const groups = ([[app.title, app.settings], [app.base ?? '', app.baseSettings], ['For each agent', app.agentSettings]] as [string, Setting[]][]).filter(([, list]) => list.length > 0);
  return <>{groups.map(([title, rows]) => <Part key={title} title={groups.length > 1 ? title : undefined}><TableFrame wrap label={`Settings, ${title}`} columns={SETTING} rows={rows} rowKey={(s) => s.name} /></Part>)}</>;
}

const Part = ({ title, children }: { title?: string; children: ReactNode }) => <section className="rf-part">{title && <h3 className="t-sub">{title}</h3>}{children}</section>;

const LEVEL: Column<Access['levels'][number]>[] = [
  { head: 'Level', width: '200px', cell: (l) => <strong>{l.label}</strong> },
  { head: 'What it allows', text: true, cell: (l) => l.note },
  { head: 'Before you give it', width: '184px', cell: (l) => l.administers && 'You sign in again' },
];
const PERMISSION: Column<Access['permissions'][number]>[] = [
  { head: 'Permission', width: '232px', cell: (p) => p.label },
  { head: 'Access', cell: (p) => (p.only === 'write' ? 'Write only' : 'Read, or read and write') },
];

/** What an agent may be allowed: levels or single permissions, and what it can be narrowed to. */
function Allowed({ app }: { app: App }) {
  const a = app.access;
  if (!a) return null;
  const { levels, permissions, scope } = a, roles = a.by === 'vendor', alone = !roles && levels.length + permissions.length === 0;
  return (
    <>
      {roles && <p className="t-body measure">You can give an agent any role from your {app.title}.</p>}
      {levels.length > 0 && <TableFrame wrap label="Levels" columns={LEVEL} rows={levels} rowKey={(l) => l.label} />}
      {permissions.length > 0 && <TableFrame label="Permissions" columns={PERMISSION} rows={permissions} rowKey={(p) => p.label} />}
      {scope && (
        <Part title={alone ? undefined : scope.label}>
          <p className="t-body measure">{scope.empty ? `You can limit an agent to specific ${scope.label.toLowerCase()}. If you don't, it can reach ${scope.empty}.` : `Choose at least one ${scope.one ?? scope.label.toLowerCase()} for each agent.`}</p>
        </Part>
      )}
    </>
  );
}

const EVENT: Column<Wake>[] = [
  { head: 'Event', width: '26%', cell: (w) => <strong>{w.did}</strong> },
  { head: 'Triggers an agent if', width: '30%', text: true, cell: (w) => (w.because.length === 1 ? w.because[0] : w.because.length > 0 && <ul className="rf-list">{w.because.map((b) => <li key={b}>{b}</li>)}</ul>) },
  { head: 'What the agent is told', text: true, cell: (w) => w.do },
];

/** A tool that asks is one that changes something: the format takes its asking for the answer to that. */
const changes = (t: Tool): boolean => !!t.changes || !!t.asks;
const toolColumns = (app: App): Column<Tool>[] => [
  { head: 'Tool', width: '232px', cell: (t) => <a className="t-mono" href={href(docRoute(app, toolSlug(t.name)))}>{t.name}</a> },
  { head: 'What it does', cell: (t) => t.about?.replace(/\s+/g, ' ') },
  { head: 'Makes changes', width: '152px', cell: (t) => (changes(t) ? 'Yes' : 'No') },
  // A column with nothing in any row is left out.
  ...(app.tools.some((t) => t.asks) ? [{ head: 'Admin approval', width: '152px', cell: (t: Tool) => t.asks && 'Sometimes' }] : []),
];

const ARGUMENT: Column<Tool['args'][number]>[] = [
  { head: 'Argument', width: '232px', mono: true, cell: (a) => a.name },
  { head: 'Required', width: '112px', cell: (a) => (a.optional ? 'No' : 'Yes') },
  { head: 'Description', text: true, cell: (a) => a.about },
];

/** One tool: what it does, whether it changes something and an administrator may be asked, and what it takes. */
function ToolPage({ app, tool }: { app: App; tool: Tool }) {
  return (
    <>
      {tool.about && <p className="rf-say measure">{tool.about}</p>}
      <Notice>{!changes(tool) ? `This tool only reads. It doesn't change anything in ${app.title}.` : `This tool can make changes in ${app.title}.${tool.asks ? " Some of them need an admin's approval first." : ''}`}</Notice>
      <Part title="Arguments">
        {tool.args.length > 0 ? <TableFrame wrap label={`Arguments of ${tool.name}`} columns={ARGUMENT} rows={tool.args} rowKey={(a) => a.name} /> : <p className="t-body">None</p>}
      </Part>
    </>
  );
}

/** The hosts as one block to copy, for whoever has to let them through. */
function Hosts({ app }: { app: App }) {
  return (
    <>
      <p className="t-body measure">The {app.title} integration connects only to {app.hosts.length === 1 ? 'this host' : 'these hosts'}.{app.hosts.some((h) => h.includes('<')) && ' Replace the parts in angle brackets with your own values.'}</p>
      <Code filename={app.hosts.length === 1 ? '1 host' : `${app.hosts.length} hosts`} code={app.hosts.join('\n')} />
    </>
  );
}

/** What starts an agent, with the agent's own instructions word for word: there, "you" is the agent, so the page says so. */
function Events({ app }: { app: App }) {
  return (
    <>
      <p className="t-body measure">When one of these happens, Crewlet starts the right agent and tells it what to do. In those instructions, “you” is the agent.</p>
      <TableFrame wrap label="Events" columns={EVENT} rows={app.wakes} rowKey={(w) => w.did} />
    </>
  );
}

/** A page of the reference, made from what the package itself says. */
export function Reference({ app, part }: { app: App; part: DocPart }) {
  if (part.tool) return <div className="rf"><ToolPage app={app} tool={part.tool} /></div>;
  return (
    <div className="rf">
      {part.slug === 'settings' && <Settings app={app} />}
      {part.slug === 'access' && <Allowed app={app} />}
      {part.slug === 'events' && <Events app={app} />}
      {part.slug === 'tools' && <div className="rf-tools"><TableFrame label="Tools" columns={toolColumns(app)} rows={app.tools} rowKey={(t) => t.name} /></div>}
      {part.slug === 'hosts' && <Hosts app={app} />}
    </div>
  );
}
