// Takes a package file apart and reads what the Hub shows of it. Whether an engine can run it is for the engine's own check to say.
import { gunzipSync } from 'node:zlib';
import { parse } from 'yaml';

const MAX_UNPACKED = 192 * 1024 * 1024;
/** The most the engine takes of any of these files. */
const MAX_TEXT = 512 * 1024;
const WANTED = /^(module\.yaml|README\.md|LICENSE|logo\.svg|products\/[a-z0-9_]+\.yaml)$/;

/** The text files of a gzipped tar that the Hub reads, by name. The program is skipped. */
export const unpack = (bytes) => {
  const tar = gunzipSync(bytes, { maxOutputLength: MAX_UNPACKED }), files = new Map();
  for (let at = 0; at + 512 <= tar.length && tar[at] !== 0;) {
    const text = (from, size) => tar.toString('utf8', at + from, at + from + size).replace(/\0.*$/s, '');
    const size = parseInt(text(124, 12).trim() || '0', 8), name = [text(345, 155), text(0, 100)].filter(Boolean).join('/');
    if (!Number.isSafeInteger(size) || size < 0 || at + 512 + size > tar.length) throw new Error('The package file is damaged.');
    if (WANTED.test(name) && size > MAX_TEXT) throw new Error(`${name} is larger than ${MAX_TEXT / 1024} KiB.`);
    if (WANTED.test(name)) files.set(name, tar.toString('utf8', at + 512, at + 512 + size));
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
};

/** Everything the Hub shows of one version. */
export const readPackage = (bytes) => {
  const files = unpack(bytes), yaml = (name) => parse(files.get(name), { maxAliasCount: 100 });
  if (!files.has('module.yaml')) throw new Error('The package has no module.yaml.');
  const products = [...files.keys()].filter((name) => name.startsWith('products/')).map((name) => [name.slice(9, -5), yaml(name)]);
  return {
    definition: yaml('module.yaml'), products: Object.fromEntries(products), readme: files.get('README.md') ?? '', logo: files.get('logo.svg') ?? '',
    licence: (files.get('LICENSE') ?? '').trim().split('\n')[0].trim(),
  };
};

/** What a link inside a logo may lead to: a part of the same file, or a picture that is in the file itself. */
const INSIDE = /^(#|data:image\/(png|jpeg|webp|gif);base64,)/i;
/** Why the Hub won't show a logo, or nothing. It is only ever drawn as an image, and this keeps a file that could do more off the site. */
export const logoProblem = (svg) => {
  if (!svg) return 'The package has no logo.svg.';
  if (/<\s*(script|foreignObject|iframe)\b/i.test(svg) || /[\s"'/]on[a-z]+\s*=/i.test(svg) || /<!(DOCTYPE|ENTITY)/i.test(svg)) return 'logo.svg may not hold scripts, event handlers, other documents or entities.';
  const links = [...svg.matchAll(/(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi), ...svg.matchAll(/url\(([^)]*)/gi)].map(([, a, b]) => (a ?? b ?? '').trim().replace(/^["']/, '').trim());
  if (links.some((to) => !INSIDE.test(to)) || /@import/i.test(svg)) return 'logo.svg may not link to anything outside itself.';
  return undefined;
};

const list = (value) => (value == null ? [] : Array.isArray(value) ? value : [value]);
/** Every host a package names, its products' too, as it writes them. */
export const hostsOf = ({ definition, products }) => [...new Set([definition, ...Object.values(products)].flatMap((part) => list(part.hosts)).map((host) => (typeof host === 'string' ? host : String(host?.host ?? ''))).filter(Boolean))].sort();
