import type { ReactNode } from 'react';
import { ArrowUpRightGlyph } from '@crewlethq/icons/glyphs';
import { ButtonLink } from '@crewlethq/ui/Button';
import { Select } from '@crewlethq/ui/Select';
import { Tabs } from '@crewlethq/ui/Tabs';
import { day } from '../../app/format';
import { href, navigate } from '../../app/router';
import { useTitle } from '../../app/title';
import { AppMark } from '../../components/AppMark';
import { docRoute } from '../../data/docs';
import { moduleOf, publisherOf, routeOf, type App } from '../../data/hub';
import { sourceOf } from '../../data/links';
import './frame.css';

export type Tab = 'overview' | 'docs' | 'versions';
const TITLES: Record<Tab, string | undefined> = { overview: undefined, docs: 'Documentation', versions: 'Versions' };

/**
 * The head every page of one integration shares: logo, name, publisher, the one-line summary, the version switcher, Source, and the tabs.
 * Overview, Documentation and Versions are drawn under it as `children`. `version` is the one looked at; left out, it is the newest. `part` is the documentation page's title, for the window's.
 */
export function IntegrationFrame({ app, tab, version, part, children }: { app: App; tab: Tab; version?: string; part?: string; children: ReactNode }) {
  const m = moduleOf(app), by = publisherOf(app), shown = version ?? m.version, sub = TITLES[tab];
  useTitle(part ? `${part} · ${app.title}` : sub ? `${app.title} ${sub.toLowerCase()}` : version ? `${app.title} ${version}` : app.title, app.summary);
  const routes: Record<Tab, string> = { overview: routeOf(app, version), docs: docRoute(app), versions: `${routeOf(app)}/versions` };
  return (
    <div className="col if">
      <header className="if-head">
        <AppMark app={app} size={56} />
        <div className="if-id">
          <h1 className="t-title">{app.title}</h1>
          <p className="t-small if-by">By: <a href={href(`/${by.id}`)}>{by.name}</a></p>
        </div>
        <div className="if-acts">
          <Select ariaLabel="Version" size="md" width="auto" align="right" value={shown} options={m.versions.map((v, i) => ({ value: v.version, label: <span className="t-mono if-ver">{v.version}</span>, text: v.version, hint: i === 0 ? 'Latest' : day(v.published) }))} onChange={(v) => navigate(routeOf(app, v === m.version ? undefined : String(v)))} />
          <ButtonLink variant="secondary" size="large" href={sourceOf(m)} target="_blank" rel="noreferrer" trailingIcon={<ArrowUpRightGlyph size={14} />}>View source</ButtonLink>
        </div>
        <p className="t-lead if-sum measure">{app.summary}</p>
      </header>
      <Tabs
        className="if-tabs" variant="pill" ariaLabel={`${app.title}, pages`} value={tab}
        items={[{ value: 'overview', label: 'Overview' }, { value: 'docs', label: 'Documentation' }, { value: 'versions', label: 'Versions' }]}
        renderItem={({ item, className, isActive, children: label, foldProps }) => <a key={item.value} className={className} href={href(routes[item.value as Tab])} aria-current={isActive ? 'page' : undefined} {...foldProps}>{label}</a>}
      />
      {children}
    </div>
  );
}
