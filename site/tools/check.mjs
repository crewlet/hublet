// Reads every page in dist and looks for what would be broken or unsafe there: links to nowhere, pages without a title or a heading, and scripts or files from elsewhere.
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve(import.meta.dirname, '../dist'), problems = [];
const pages = fs.readdirSync(DIST, { recursive: true }).filter((file) => file.endsWith('.html'));
const routes = new Set(pages.map((file) => (file === 'index.html' ? '/' : `/${file.replaceAll(path.sep, '/').replace(/\.html$/, '')}`)));
/** In one pass, so what was escaped twice is unescaped once. */
const plain = (text) => text.replace(/&(amp|quot|#x27|lt|gt);/g, (_, name) => ({ amp: '&', quot: '"', '#x27': "'", lt: '<', gt: '>' })[name]);

for (const file of pages) {
  const html = fs.readFileSync(path.join(DIST, file), 'utf8'), wrong = (what) => problems.push(`${file}: ${what}`);
  if (!/<title>[^<]+<\/title>/.test(html)) wrong('has no title');
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) wrong('needs exactly one h1');
  if (/<!--(head|page)-->/.test(html)) wrong('was not filled in');
  // Cloudflare hides what looks like an email address, such as the package eas-cli@27.2.0, outside of these two marks.
  if (!/<body>\s*<!--email_off-->\s*<div id="root">[^]*<\/div>\s*<!--\/email_off-->\s*<\/body>/.test(html)) wrong('lets Cloudflare hide what looks like an email address');
  const ids = new Set([...html.matchAll(/\sid="([^"]*)"/g)].map((m) => plain(m[1])));
  for (const [, found] of html.matchAll(/<a\s[^>]*?href="([^"]*)"/g)) {
    const to = plain(found);
    if (/^(https:|mailto:)/.test(to)) continue;
    const [route, part] = to.split('#');
    if (!route ? part && !ids.has(decodeURIComponent(part)) : !/^\/(?!\/)/.test(route) || !routes.has(decodeURI(route.split('?')[0]))) wrong(`links to ${to}, which isn't there`);
  }
  for (const [, tag, found] of html.matchAll(/<(script|img|link|source|iframe)\s[^>]*?(?:src|href)="([^"]*)"/g)) {
    if (tag === 'link' && found.startsWith('https://hub.crewlet.com/')) continue;
    if (!/^\/(?!\/)/.test(found)) wrong(`loads ${found} from elsewhere`);
    else if (!fs.existsSync(path.join(DIST, found))) wrong(`loads ${found}, which isn't there`);
  }
  // The policy in public/_headers would stop it.
  if (/<script(?![^>]*\ssrc=)/.test(html)) wrong('has a script of its own');
}
for (const problem of problems.slice(0, 50)) console.error(problem);
if (problems.length) { console.error(`${problems.length} problems in ${pages.length} pages.`); process.exit(1); }
console.log(`${pages.length} pages are fine.`);
