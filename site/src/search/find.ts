import { docParts, docRoute, toolSlug } from '../data/docs';
import { apps, canOf, categoryOf, publisherOf, publishers, routeOf, type App } from '../data/hub';

/** One thing the search can open. `words` is what it is found by, lower case. A page of the Hub's own has no app. */
export interface Hit { id: string; app?: App; label: string; hint: string; to: string; words: string; mono?: boolean }
export interface Found { integrations: Hit[]; pages: Hit[]; tools: Hit[]; hub: Hit[] }

const low = (...parts: (string | undefined)[]): string => parts.filter(Boolean).join(' ').toLowerCase();
const integrations: Hit[] = apps.map((app) => ({ id: `app:${app.id}`, app, label: app.title, hint: canOf(app), to: routeOf(app), words: low(app.title, app.id, categoryOf(app), app.summary, canOf(app), publisherOf(app).name) }));
// A page that a package's apps share is found once, under the app it speaks of.
const pages: Hit[] = apps.flatMap((app) => docParts(app).filter((p) => !p.tool && !p.of).map((p) => ({ id: `doc:${app.id}:${p.slug}`, app, label: p.title, hint: app.title, to: docRoute(app, p.slug), words: low(p.title, app.title) })));
const tools: Hit[] = apps.flatMap((app) => app.tools.map((t) => ({ id: `tool:${app.id}:${t.name}`, app, label: t.name, hint: app.title, to: docRoute(app, toolSlug(t.name)), words: low(t.name, t.name.replaceAll('_', ' '), app.title), mono: true })));

const hub: Hit[] = [
  { id: 'hub:browse', label: 'All integrations', hint: 'Search and filter the full list', to: '/browse', words: 'all integrations browse category filters' },
  { id: 'hub:publish', label: 'Publish an integration', hint: 'Build your own and list it here', to: '/publish', words: 'publish an integration module.yaml sdk' },
  ...publishers.map((p) => ({ id: `hub:${p.id}`, label: p.name, hint: 'Publisher', to: `/${p.id}`, words: low(p.name, p.id, 'publisher') })),
];

/** Every word of the query has to be there. What begins with the query comes first. */
const match = (all: Hit[], query: string, most: number): Hit[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean), first = words[0] ?? '';
  return all.filter((h) => words.every((w) => h.words.includes(w))).sort((a, b) => Number(b.label.toLowerCase().startsWith(first)) - Number(a.label.toLowerCase().startsWith(first))).slice(0, most);
};

/** With nothing typed: the integrations. Else integrations, documentation pages, tools and the Hub's own pages that match. */
export const find = (query: string): Found =>
  query.trim() ? { integrations: match(integrations, query, 21), pages: match(pages, query, 6), tools: match(tools, query, 8), hub: match(hub, query, 3) } : { integrations, pages: [], tools: [], hub: [] };
