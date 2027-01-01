import { parseMarkdown } from '@crewlethq/ui/Markdown';
import { apps, baseOf, moduleOf, routeOf, saysAccess, type App, type Tool } from './hub';
import { readmeAt } from './links';

/**
 * One page of an app's documentation, under its group in the tree. A guide part carries its Markdown, a tool's page its tool. `of` is the app
 * a shared README's page speaks of, where that is another one: Google Cloud's levels, read under AdMob. `anchor` is what the README's own
 * links call the page.
 */
export interface DocPart { slug: string; title: string; group: string; body?: string; tool?: Tool; of?: App; anchor?: string }
interface Section { title: string; body: string }

/** A heading as a part's name in the address, by GitHub's own rule, so the README's links to its headings hold: "What it can't do" is `what-it-cant-do`. */
export const slugOf = (title: string): string => title.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-');

/** Cuts Markdown at the headings of one level. A `#` inside a code fence is a comment of a script, never a heading. */
const cut = (md: string, marks: string): { lead: string; sections: Section[] } => {
  const lead: string[] = [], found: { title: string; lines: string[] }[] = [];
  let fenced = false;
  for (const line of md.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (!fenced && line.startsWith(marks + ' ')) found.push({ title: line.slice(marks.length + 1).trim(), lines: [] });
    else (found.at(-1)?.lines ?? lead).push(line);
  }
  return { lead: lead.join('\n').replace(/^# .*\n/, '').trim(), sections: found.map((f) => ({ title: f.title, body: f.lines.join('\n').trim() })) };
};

/**
 * The README as guide pages. The opening is "Introduction", each `##` a page. An app that has only a section of a shared README
 * (AdMob in Google Cloud's) opens with its own section, then the package's pages follow as a group of their own, without the other apps' sections.
 */
const guide = (app: App): DocPart[] => {
  const { lead, sections } = cut(moduleOf(app).readme, '##');
  const others = new Set(apps.filter((a) => a.module === app.module && a.section).map((a) => a.section as string));
  const parts: DocPart[] = [];
  let own = lead;
  const pages = sections.map((s) => {
    const inner = cut(s.body, '###');
    const mine = inner.sections.find((x) => x.title === app.section);
    if (mine) own = mine.body;
    if (!inner.sections.some((x) => others.has(x.title))) return s;
    const kept = inner.sections.filter((x) => !others.has(x.title)).map((x) => `### ${x.title}\n\n${x.body}`);
    return { title: s.title, body: [inner.lead, ...kept].join('\n\n') };
  });
  // That nobody has tried it yet stands on the overview, once: the opening leaves that paragraph out.
  own = own.split(/\n{2,}/).filter((p) => !/^(> ?)?\**Nobody has tried/.test(p)).join('\n\n');
  if (own) parts.push({ slug: 'introduction', title: 'Introduction', group: 'Guide', body: own });
  const of = app.section ? baseOf(app) : undefined;
  for (const s of pages) parts.push({ slug: slugOf(s.title) || 'more', anchor: slugOf(s.title), title: s.title, group: of?.title ?? 'Guide', body: s.body, of });
  return parts;
};

/** The reference pages the data can fill. A part the app has nothing for is left out. */
const reference = (app: App): DocPart[] => {
  const parts: DocPart[] = [];
  const add = (slug: string, title: string, has: boolean) => { if (has) parts.push({ slug, title, group: 'Reference' }); };
  add('settings', 'Settings', app.settings.length + app.baseSettings.length + app.agentSettings.length > 0);
  add('access', 'Access', saysAccess(app.access));
  add('events', 'Events', app.wakes.length > 0);
  add('tools', 'Tools', app.tools.length > 0);
  for (const tool of app.tools) parts.push({ slug: toolSlug(tool.name), title: tool.name, group: 'Reference', tool });
  add('hosts', 'Hosts', app.hosts.length > 0);
  return parts;
};

export const toolSlug = (name: string): string => `tool-${name}`;
const made = new Map<string, DocPart[]>();
/** Every documentation page of an app, in the order of the tree: Guide, then Reference. */
export const docParts = (app: App): DocPart[] => {
  let parts = made.get(app.id);
  if (!parts) {
    // The reference keeps its names. A heading of the README that has the same one, or the one of an earlier heading, gets a number.
    const fixed = reference(app), taken = new Set(fixed.map((p) => p.slug));
    const free = (slug: string, n = 1): string => { const name = n > 1 ? `${slug}-${n}` : slug; return taken.has(name) ? free(slug, n + 1) : name; };
    parts = [...guide(app).map((p) => { const slug = free(p.slug); taken.add(slug); return { ...p, slug }; }), ...fixed];
    made.set(app.id, parts);
  }
  return parts;
};
/** A part's route, and the route of the documentation's first page. */
export const docRoute = (app: App, slug?: string): string => `${routeOf(app)}/docs/${slug ?? docParts(app)[0]?.slug ?? 'introduction'}`;

/** The headings inside a guide part, for its outline and for links that land on one. */
export const headingsOf = (part: DocPart): { id: string; label: string; level: number }[] =>
  parseMarkdown(part.body ?? '').flatMap((b) => (b.kind === 'heading' ? [{ id: slugOf(b.text), label: b.text.replace(/[`*]/g, ''), level: b.level }] : []));

/**
 * Where a link inside the app's README leads. `#a-heading` is a page of the documentation, a place on one, or the page of the app whose section
 * it names; anything else without a scheme is a file beside the README at GitHub.
 */
export const readmeLink = (app: App) => (to: string): string => {
  if (!to.startsWith('#')) return URL.parse(to, readmeAt(moduleOf(app)))?.href ?? '';
  const slug = to.slice(1), parts = docParts(app).filter((p) => p.body !== undefined), page = parts.find((p) => p.anchor === slug || p.slug === slug);
  if (page) return docRoute(app, page.slug);
  const owner = apps.find((a) => a.module === app.module && a.section && slugOf(a.section) === slug);
  if (owner) return docRoute(owner);
  const holder = parts.find((p) => headingsOf(p).some((h) => h.id === slug));
  return holder ? `${docRoute(app, holder.slug)}#${slug}` : readmeAt(moduleOf(app)) + to;
};
