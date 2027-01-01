// Writes one HTML file for each page into dist, out of the server build, with the page's own head. Cloudflare Pages serves `x.html` as `/x`.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

process.env.NODE_ENV = 'production';
const SITE = path.resolve(import.meta.dirname, '..'), DIST = path.join(SITE, 'dist'), AT = 'https://hub.crewlet.com';
const { counts, render, routes } = await import(pathToFileURL(path.join(SITE, '.ssr/server.js')).href);
const shell = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
/** One sentence or two, which is what a search engine shows. */
const short = (text) => { const line = text.replace(/\s+/g, ' ').trim(); return line.length > 200 ? `${line.slice(0, line.lastIndexOf(' ', 199))} …` : line; };

/** A version's page is there to link to. The one to find is the integration's own. */
const main = (route) => route.replace(/\/v\/[^/]+$/, '');

const write = (file, route) => {
  const { html, head } = render(route), title = escape(head.title), about = escape(short(head.about)), lost = file === '404.html';
  const lines = [
    `<title>${title}</title>`, `<meta name="description" content="${about}">`,
    ...(lost ? ['<meta name="robots" content="noindex">'] : [`<link rel="canonical" href="${AT}${encodeURI(main(route))}">`]),
    '<meta property="og:site_name" content="Crewlet Hub">', '<meta property="og:type" content="website">', `<meta property="og:title" content="${title}">`, `<meta property="og:description" content="${about}">`,
  ].join('\n');
  const target = path.join(DIST, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  // As functions, so nothing in a page is read as a pattern of the replacement.
  fs.writeFileSync(target, shell.replace('<!--head-->', () => lines).replace('<!--page-->', () => html));
};

const all = routes();
for (const route of all) write(route === '/' ? 'index.html' : `${route.slice(1)}.html`, route);
write('404.html', '/404');
const found = all.filter((route) => route === main(route));
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${found.map((route) => `<url><loc>${AT}${encodeURI(route)}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${AT}/sitemap.xml\n`);
console.log(`${all.length + 1} pages for ${counts.integrations} integrations in ${counts.packages} packages.`);
