import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from './App';
import { goTo } from './app/router';
import { headOf, type Head } from './app/title';
import { docParts, docRoute } from './data/docs';
import { apps, modules, moduleOf, publishers, routeOf } from './data/hub';

/** One page's HTML, and what its head says. */
export const render = (path: string): { html: string; head: Head } => {
  goTo(path);
  const html = renderToString(<StrictMode><App /></StrictMode>);
  return { html, head: headOf() };
};

/** Every page there is. */
export const routes = (): string[] => [
  '/', '/browse', '/publish', ...publishers.map((p) => `/${p.id}`),
  ...apps.flatMap((app) => [routeOf(app), `${routeOf(app)}/versions`, ...docParts(app).map((part) => docRoute(app, part.slug)), ...moduleOf(app).versions.map((v) => routeOf(app, v.version))]),
];

export const counts = { integrations: apps.length, packages: modules.length };
