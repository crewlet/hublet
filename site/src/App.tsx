import type { ReactNode } from 'react';
import { match, useLocation } from './app/router';
import { docParts } from './data/docs';
import { appOf, moduleOf, publishers, versionOf } from './data/hub';
import { Browse } from './pages/browse/Browse';
import { Docs } from './pages/docs/Docs';
import { Home } from './pages/home/Home';
import { IntegrationFrame } from './pages/integration/IntegrationFrame';
import { Overview } from './pages/integration/Overview';
import { Lost } from './pages/lost/Lost';
import { Publish } from './pages/publish/Publish';
import { Publisher } from './pages/publisher/Publisher';
import { Versions } from './pages/versions/Versions';
import { Shell } from './shell/Shell';

/** Every route, in one place. Pages of one integration are drawn inside IntegrationFrame, which gives them the head and the tabs. */
const page = (path: string): ReactNode => {
  if (path === '/') return <Home />;
  if (path === '/browse') return <Browse />;
  if (path === '/publish') return <Publish />;
  const by = publishers.find((p) => path === `/${p.id}`);
  if (by) return <Publisher key={by.id} by={by} />;
  const of = match('/:by/:id', path.split('/').slice(0, 3).join('/')), app = of && appOf(`${of.by}/${of.id}`);
  if (!app) return <Lost />;
  const rest = path.split('/').slice(3).join('/');
  if (!rest) return <IntegrationFrame app={app} tab="overview"><Overview app={app} /></IntegrationFrame>;
  if (rest === 'versions') return <IntegrationFrame app={app} tab="versions"><Versions app={app} /></IntegrationFrame>;
  const version = match('v/:version', rest)?.version, slug = match('docs/:part', rest)?.part;
  // A version that never was is a page that is not there.
  if (version && versionOf(moduleOf(app), version)) return <IntegrationFrame app={app} tab="overview" version={version}><Overview app={app} version={version} /></IntegrationFrame>;
  const part = slug && docParts(app).find((x) => x.slug === slug);
  if (part) return <IntegrationFrame app={app} tab="docs" part={part.title}><Docs app={app} part={part} /></IntegrationFrame>;
  return <Lost />;
};

export function App() {
  const { path } = useLocation();
  return <Shell>{page(path)}</Shell>;
}
