import raw from './hub.json';

/** What the Hub knows of each app, read out of the listed packages by tools/data.mjs. */
export interface Setting { name: string; label?: string; kind?: string; hint?: string; more?: string; example?: string; preset?: string; options?: { label: string; note?: string }[]; optional?: boolean; only?: boolean; units?: string }
export interface Tool { name: string; about?: string; args: { name: string; about?: string; optional?: boolean }[]; changes?: boolean; asks?: boolean }
export interface Wake { did: string; because: string[]; do: string }
/** `vendor`: the levels are the app's own roles, which the package lists only once it is connected. */
export interface Access { by: 'app' | 'vendor' | 'permissions' | 'levels'; levels: { label: string; note?: string; administers?: boolean }[]; permissions: { label: string; only?: string }[]; scope?: { label: string; one?: string; empty?: string } }
/** Whether a package says anything on what an agent may be allowed. */
export const saysAccess = (a?: Access): a is Access => !!a && (a.by === 'vendor' || a.levels.length > 0 || a.permissions.length > 0 || !!a.scope);
export interface Version { version: string; published: string; digest: string; changes: string[] }
/** Whose GitHub account a package is in. `id` is the account as it stands in addresses. */
export interface Publisher { id: string; name: string }
/** A package: what is versioned, published and installed. It carries one app, or several that rest on one connection. `id` is its listing's. */
export interface Module { id: string; name: string; title: string; version: string; publisher: string; source: string; repository: string; folder?: string; licence: string; untried?: string; readme: string; versions: Version[] }
/** What agents can do there, how they sign in, and what a person brings. `shared`: all agents use one sign-in. */
export interface Words { can: string; use: string; need: string; shared?: boolean }
/** An app, as people look for it. `base` is the app that has to be connected before it. Its logo is the kit's (`mark`) or the package's own (`logo`). */
export interface App { id: string; title: string; module: string; base?: string; mark?: string; logo?: string; category: string; summary: string; words?: Words; section?: string; hosts: string[]; settings: Setting[]; baseSettings: Setting[]; agentSettings: Setting[]; access?: Access; wakes: Wake[]; tools: Tool[] }

export const { modules, apps, categories, publishers } = raw as unknown as { categories: { id: string; label: string }[]; publishers: Publisher[]; modules: Module[]; apps: App[] };
/** By publisher and name, as in its address: `crewlet/slack`. */
export const appOf = (id: string): App | undefined => apps.find((a) => a.id === id);
/** Crewlet's own, for the pages that show a few by name. */
export const own = (...names: string[]): App[] => names.map((name) => appOf(`crewlet/${name}`)).filter((a): a is App => !!a);
export const moduleOf = (app: App): Module => modules.find((m) => m.id === app.module) as Module;
export const categoryOf = (app: App): string => categories.find((c) => c.id === app.category)?.label ?? '';
export const addressOf = (m: Module, version = m.version): string => `${m.source}:${version}`;
export const versionOf = (m: Module, version: string): Version | undefined => m.versions.find((v) => v.version === version);
/** The newest version, which the versions list begins with. */
export const newestOf = (m: Module): Version => m.versions[0] as Version;
/** The app's route; with a version, that version's overview. Give it to `href()`. */
export const routeOf = (app: App, version?: string): string => `/${app.id}${version ? `/v/${version}` : ''}`;
export const publisherOf = (app: App): Publisher => publishers.find((p) => p.id === moduleOf(app).publisher) as Publisher;
/** What agents can do there, in a few words. */
export const canOf = (app: App): string => app.words?.can ?? app.summary;
/** The other apps of the same package, and the one that has to be connected before this one. */
export const siblingsOf = (app: App): App[] => apps.filter((a) => a.module === app.module && a.id !== app.id);
export const baseOf = (app: App): App | undefined => (app.base ? apps.find((a) => a.module === app.module && !a.base && a.title === app.base) : undefined);
