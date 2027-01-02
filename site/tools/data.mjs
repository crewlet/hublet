// Writes src/data/hub.json and the logos under public/logos from the listings and the packages they name. No value is written by hand here.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { files, partsOf, publisherOf, readListing, ROOT, versionsOf } from '../../scripts/lib/listing.mjs';
import { logoProblem, readPackage } from '../../scripts/lib/package.mjs';
import { NotPublic, open } from '../../scripts/lib/registry.mjs';

const SITE = path.resolve(import.meta.dirname, '..'), CACHE = path.join(ROOT, '.cache/packages'), LOGOS = path.join(SITE, 'public/logos');
const AT_ONCE = 6;
const json = (file) => JSON.parse(fs.readFileSync(path.join(SITE, 'wording', file), 'utf8'));
const sum = (text) => createHash('sha256').update(text).digest('hex');
const list = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);

/** A package by its digest, which never changes what it names: read once, then from the disk. */
const packageOf = async (address, digest) => {
  const kept = path.join(CACHE, `${digest.slice('sha256:'.length)}.json`);
  try { return JSON.parse(fs.readFileSync(kept, 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const held = readPackage(await (await open(address)).file(digest));
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(kept, JSON.stringify(held));
  return held;
};

// Plainer words for texts of Crewlet's own packages. A text that a package has changed since is shown as the package has it.
const NEW = json('texts.json'), GUIDES = json('guides.json'), APPS = json('apps.json'), used = new Set();
const TEXTS = new Set(['summary', 'untried', 'label', 'hint', 'more', 'note', 'one', 'empty', 'did', 'do', 'because', 'about']);
const worded = (text) => { if (typeof text !== 'string' || !Object.hasOwn(NEW, text)) return text; used.add(text); return NEW[text]; };
const reword = (x, key) => (Array.isArray(x) ? x.map((y) => reword(y, key)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, reword(y, k)])) : TEXTS.has(key) ? worded(x) : x);
const guideOf = (name, readme) => {
  if (sum(readme) === GUIDES[name]) return fs.readFileSync(path.join(SITE, `wording/guides/${name}.md`), 'utf8');
  console.log(`crewlet/${name}: its README has changed since wording/guides/${name}.md was written, so the README itself is shown.`);
  return readme;
};

// A place in an address: what the setting has when it is left alone, else what a person puts there.
const PLACE = { 'company.site': '<site>', 'base.site': '<your site>', 'company.site.mcp': 'mcp.<site>', 'company.home_region': '<region>', 'company.home_region.mcp': '<region>', 'company.home_region.global': '<region>', region: '<region>' };
const place = (text, own = {}) => text.replace(/\{([^}]+)\}/g, (_, key) => { const preset = own[key.split('.')[1]]?.default; return typeof preset === 'string' && /^https?:/.test(preset) ? preset.replace(/^https?:\/\//, '') : PLACE[key] ?? `<${key.split('.').pop()}>`; });
const hosts = (all, own) => [...new Set(list(all).flatMap((x) => (typeof x === 'string' ? [place(x, own)] : (x.where?.service ?? ['']).map((service) => place(x.host.replace('{service}', service), own)))))];
/** Sentences that hold a place, such as {level}, are read by the engine alone and stay out. */
const said = (x) => (typeof x === 'string' && !/\{\w+\.\w+/.test(x) ? x : undefined);
/** Nobody has to answer a list that the company's units fill in, nor a switch. */
const settings = (half) => Object.entries(half?.settings ?? {}).map(([name, s]) => ({ name, label: s.label, kind: s.kind, hint: said(s.hint), more: said(s.more), example: s.example, preset: typeof s.default === 'string' ? s.default : undefined, options: s.options?.map((o) => ({ label: o.label, note: o.note })), optional: !!s.optional || s.default !== undefined || !!s.units || s.kind === 'toggle' || undefined, only: s.only ? true : undefined, units: s.units }));
/** Events that read the same are one, with every reason any of them has. */
const events = (webhook) => {
  const found = [];
  for (const event of webhook?.events ?? []) {
    const because = [...new Set(list(event.for).map((who) => who.because).filter((x) => x && !x.includes('{')))], same = found.find((x) => x.did === event.did);
    if (same) same.because = [...new Set([...same.because, ...because])];
    else found.push({ did: event.did, because, do: (event.do ?? '').trim() });
  }
  return found;
};
const tools = (all) => Object.entries(all ?? {}).map(([name, x]) => ({ name, about: x.about?.trim(), args: Object.entries(x.args ?? {}).map(([arg, a]) => ({ name: arg, about: a.about, optional: !!a.optional || undefined })), changes: x.writes ?? (x.by ? undefined : !x.get), asks: !!x.asks || undefined }));
const access = (a) => (a ? { by: a.levels === 'program' ? 'vendor' : a.permissions ? 'permissions' : a.levels ? 'levels' : 'app', levels: Array.isArray(a.levels) ? a.levels.map((l) => ({ label: l.label, note: l.note, administers: !!l.administers || undefined })) : [], permissions: Object.entries(a.permissions ?? {}).map(([key, p]) => ({ label: p.label ?? key, only: p.only })), scope: a.scope ? { label: a.scope.label, one: a.scope.one, empty: a.scope.empty } : undefined } : undefined);

/** Pictures and badges in a README are files elsewhere, which the site doesn't load. */
const PICTURE = /\[!\[[^\]\n]{0,500}\]\([^)\n]{0,2000}\)\]\([^)\n]{0,2000}\)|!\[[^\]\n]{0,500}\]\([^)\n]{0,2000}\)/g;

/** A logo as a file of its own, named after what is in it. */
const logoOf = (svg, id) => {
  const wrong = logoProblem(svg);
  if (wrong) throw new Error(`${id}: ${wrong}`);
  const name = `${sum(svg).slice(0, 16)}.svg`;
  fs.writeFileSync(path.join(LOGOS, name), svg);
  return `/logos/${name}`;
};

const read = async (file) => {
  const listing = readListing(file), { publisher, name: key } = partsOf(file), crewlet = publisher === 'crewlet';
  const order = versionsOf(listing).reverse(), version = order[0], held = await packageOf(listing.package, listing.versions[version].digest);
  const m = held.definition, readme = (crewlet ? guideOf(key, held.readme) : held.readme).replace(PICTURE, ''), title = /^# +(.+)$/m;
  const module = {
    id: `${publisher}/${key}`, name: key, title: m.title, version, publisher, source: listing.package, repository: listing.repository, folder: listing.folder, licence: held.licence || '-', readme,
    untried: /^[> \t*]*(Nobody has tried .*)$/m.exec(readme)?.[1].replace(/\*\*/g, '').replace(/ If something works.*$/, '').trim(),
    versions: order.map((v) => ({ version: v, published: listing.versions[v].published, digest: listing.versions[v].digest, changes: listing.versions[v].changes ?? [] })),
  };
  const appFrom = (name, d, base) => {
    const id = name.replace(new RegExp(`^${key}_`), '').replaceAll('_', '-'), words = crewlet ? APPS[id] : undefined, heading = new RegExp(`^### +${d.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} *$`, 'm');
    return {
      id: `${publisher}/${id}`, title: d.title, module: module.id, base: base?.title, mark: words?.mark, logo: words?.mark ? undefined : logoOf(held.logo, module.id), category: d.category, summary: d.summary,
      words: words && { can: words.can, use: words.use, need: words.need, shared: words.shared }, section: words?.section ?? (base && heading.test(readme) ? d.title : undefined),
      hosts: hosts(d.hosts, d.company?.settings), settings: settings(d.company), baseSettings: base ? settings(base.company) : [], agentSettings: settings(d.agent), access: access(d.agent?.access), wakes: events(d.webhook), tools: tools(d.tools),
    };
  };
  if (!title.test(readme)) console.log(`${module.id}: its README has no title.`);
  const products = list(m.products).filter((name) => held.products[name]);
  const found = [...(!products.length || m.agent ? [appFrom(key, m)] : []), ...products.map((name) => appFrom(name, held.products[name], m))];
  const out = { module, apps: found };
  return crewlet ? reword(out) : out;
};

fs.rmSync(LOGOS, { recursive: true, force: true });
fs.mkdirSync(LOGOS, { recursive: true });
const waiting = files().map((file, i) => [i, file]), read_ = [], gone = [];
/** One whose package is gone is left out. It is asked for twice, since a registry can refuse for a moment. */
const readOrGone = async (file, left = 1) => {
  try { return await read(file); } catch (error) {
    if (!(error instanceof NotPublic)) throw error;
    if (!left) { gone.push(file); return undefined; }
    await new Promise((done) => setTimeout(done, 5000));
    return readOrGone(file, left - 1);
  }
};
await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let next = waiting.shift(); next; next = waiting.shift()) read_[next[0]] = await readOrGone(next[1]); }));
// Nobody can install it, and an author's clean-up may not stop the website for everyone else. Ours, or many at once, is a registry that refuses.
if (gone.some((file) => partsOf(file).publisher === 'crewlet') || new Set(gone.map((file) => partsOf(file).publisher)).size > Math.max(2, files().length / 20)) throw new Error(`These packages can't be downloaded: ${gone.join(', ')}`);
for (const file of gone) console.log(`${process.env.GITHUB_ACTIONS ? '::warning::' : ''}${file}: its package can't be downloaded anymore, so the website leaves it out.`);

const modules = read_.filter(Boolean).map((it) => it.module), apps = read_.filter(Boolean).flatMap((it) => it.apps), ids = new Set();
for (const { id } of apps) { if (ids.has(id)) throw new Error(`Two integrations have the address /${id}.`); ids.add(id); }
const LABEL = { chat: 'Chat', work: 'Work', docs: 'Docs', code: 'Code', alerts: 'Alerts', cloud: 'Cloud', mobile: 'Mobile', advertising: 'Advertising', analytics: 'Analytics', design: 'Design', support: 'Support', sales: 'Sales', payments: 'Payments', ad_revenue: 'Ad revenue', other: 'Other' };
const inUse = new Set(apps.map((a) => a.category));
for (const category of inUse) if (!LABEL[category]) throw new Error(`The category ${category} has no name here.`);
const publishers = [...new Map(modules.map((m) => [m.publisher, { id: m.publisher, name: publisherOf(m) }])).values()];
fs.writeFileSync(path.join(SITE, 'src/data/hub.json'), JSON.stringify({ categories: Object.keys(LABEL).filter((id) => inUse.has(id)).map((id) => ({ id, label: LABEL[id] })), publishers, modules, apps }));
console.log(`${apps.length} integrations in ${modules.length} packages, ${modules.reduce((n, m) => n + m.versions.length, 0)} versions.`);
const left = Object.keys(NEW).filter((text) => !used.has(text));
if (left.length) console.log(`${left.length} texts in wording/texts.json are in no package any more.`);
if (process.argv.includes('--wording')) console.log(JSON.stringify(left, null, 1));
