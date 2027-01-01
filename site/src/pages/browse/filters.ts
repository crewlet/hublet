import { apps, canOf, categories, categoryOf, moduleOf, publisherOf, type App } from '../../data/hub';

/** One group of choices at the left of the list: its name in the address, its label, and which of its choices an integration belongs to. */
export interface Group { id: string; label: string; options: { value: string; label: string }[]; of: (app: App) => string }

export const GROUPS: Group[] = [
  { id: 'kind', label: 'Category', options: categories.map((c) => ({ value: c.id, label: c.label })), of: (a) => a.category },
  { id: 'signin', label: 'Sign-in', options: [{ value: 'own', label: 'Separate for each agent' }, { value: 'company', label: 'Shared by all agents' }], of: (a) => (a.words?.shared ? 'company' : 'own') },
  { id: 'events', label: 'Events', options: [{ value: 'yes', label: 'Can trigger agents' }], of: (a) => (a.wakes.length ? 'yes' : '') },
];

/** What is narrowed by: words, and the choices of each group. */
export interface Filters { words: string; on: Record<string, string[]> }

export const filtersOf = (query: URLSearchParams): Filters => ({
  words: query.get('q') ?? '',
  on: Object.fromEntries(GROUPS.map((g) => [g.id, (query.get(g.id) ?? '').split(',').filter((v) => g.options.some((o) => o.value === v))])),
});

const byName = [...apps].sort((a, b) => a.title.localeCompare(b.title, 'en'));
const textOf = (a: App): string => [a.title, moduleOf(a).title, categoryOf(a), a.summary, canOf(a), publisherOf(a).name].join(' ').toLowerCase();

/** The integrations that match, by name. Choices of one group widen it, groups narrow each other. `but` leaves one group out, for the counts beside its choices. */
export const matching = ({ words, on }: Filters, but?: string): App[] => {
  const all = words.toLowerCase().split(/\s+/).filter(Boolean);
  return byName.filter((a) => all.every((w) => textOf(a).includes(w)) && GROUPS.every((g) => g.id === but || !on[g.id]?.length || on[g.id]?.includes(g.of(a))));
};
