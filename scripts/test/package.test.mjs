import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import test from 'node:test';
import { hostsOf, logoProblem, readPackage, unpack } from '../lib/package.mjs';
import { byVersion, isPackage } from '../lib/registry.mjs';
import { differences } from '../new-versions.mjs';

const tar = (files) => gzipSync(Buffer.concat([...Object.entries(files).flatMap(([name, text]) => {
  const head = Buffer.alloc(512), body = Buffer.from(text);
  head.write(name, 0); head.write(body.length.toString(8).padStart(11, '0'), 124);
  return [head, body, Buffer.alloc((512 - (body.length % 512)) % 512)];
}), Buffer.alloc(1024)]));
const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>';

test('reads a package', () => {
  const held = readPackage(tar({ 'module.yaml': 'name: acme\ntitle: Acme\nhosts: [b.example, a.example]\n', 'README.md': '# Acme', LICENSE: 'MIT License\n\nmore', 'logo.svg': SVG, 'module.wasm': '\0asm', 'products/one.yaml': 'title: One\nhosts: c.example\n' }));
  assert.equal(held.definition.title, 'Acme');
  assert.equal(held.licence, 'MIT License');
  assert.deepEqual(hostsOf(held), ['a.example', 'b.example', 'c.example']);
});

test('leaves every file but the ones it knows', () => assert.deepEqual([...unpack(tar({ 'module.yaml': 'name: a', '../escape': 'x', 'products/../../x.yaml': 'x', 'module.wasm': 'x' })).keys()], ['module.yaml']));
test('a damaged archive is refused', () => { const head = Buffer.alloc(1024); head.write('README.md', 0); head.write('77777777777', 124); assert.throws(() => unpack(gzipSync(head))); });
test('a package without module.yaml is refused', () => assert.throws(() => readPackage(tar({ 'README.md': 'x' }))));
test('YAML that grows without end is refused', () => {
  const bomb = `a0: &a0 [x,x,x,x,x,x,x,x,x]\n${Array.from({ length: 9 }, (_, i) => `a${i + 1}: &a${i + 1} [${Array(9).fill(`*a${i}`).join(',')}]`).join('\n')}\n`;
  assert.throws(() => readPackage(tar({ 'module.yaml': bomb })));
});

test('takes plain logos', () => {
  for (const svg of [SVG, '<svg><use href="#a"/><path fill="url(#b)"/></svg>', '<svg><image href="data:image/png;base64,AAAA"/></svg>']) assert.equal(logoProblem(svg), undefined, svg);
});
test('refuses logos that could do more', () => {
  for (const svg of ['', '<svg><script>1</script></svg>', '<svg onload="x()"></svg>', '<svg><path/onclick=x></svg>', '<svg><foreignObject/></svg>', '<svg><image href="https://evil.example/x.png"/></svg>', '<svg><a xlink:href="javascript:x()"/></svg>', '<svg><image href="data:image/svg+xml;base64,AAAA"/></svg>', '<svg><path style="fill:url(//evil.example)"/></svg>', '<svg><style>@import "x"</style></svg>', '<!DOCTYPE svg [<!ENTITY a "b">]><svg/>']) assert.ok(logoProblem(svg), svg);
});

test('knows addresses on ghcr.io', () => {
  for (const ok of ['ghcr.io/acme/crewlet-translate', 'ghcr.io/crewlet/integrations/google_cloud']) assert.ok(isPackage(ok), ok);
  for (const no of ['ghcr.io/acme', 'ghcr.io/acme/', 'ghcr.io/Acme/x', 'ghcr.io/acme/x:1.0.0', 'ghcr.io/acme/../x', 'ghcr.io/acme/x y', 'https://ghcr.io/acme/x', undefined, 4]) assert.ok(!isPackage(no), String(no));
});
test('orders versions by their numbers', () => assert.deepEqual(['0.10.0', '0.9.1', '1.0.0', '0.9.0'].sort(byVersion), ['0.9.0', '0.9.1', '0.10.0', '1.0.0']));

test('says what a company would want to know of a new version', () => {
  const held = (over = {}, logo = SVG) => ({ definition: { title: 'Acme', summary: 's', category: 'other', hosts: ['a.example'], ...over }, products: {}, logo });
  assert.deepEqual(differences(held(), held()), []);
  assert.deepEqual(differences(held(), held({ title: 'Slack', hosts: ['b.example'] }, `${SVG} `)), ['title: Acme -> Slack', 'logo: changed', 'new host: b.example', 'host gone: a.example']);
});
