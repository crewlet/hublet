import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test, { after, beforeEach } from 'node:test';
import { newListing, parseListing, versionsOf } from '../lib/listing.mjs';

const DIGEST = `sha256:${'a'.repeat(64)}`, OTHER = `sha256:${'b'.repeat(64)}`, AT = 'integrations/acme/acme_translate.yaml';
const LISTING = newListing({ package: 'ghcr.io/acme/crewlet-translate', repository: 'acme/crewlet-translate', ids: { owner: 1, repository: 2 }, versions: { '1.0.0': { published: '2027-01-12', digest: DIGEST } } });

// A GitHub with one file on main. `moves` is how often somebody else's commit lands just before ours.
const hub = {};
beforeEach(() => Object.assign(hub, { head: 'start', text: LISTING, moves: 0, refuses: false, made: [], updates: [] }));
const server = createServer(async (request, response) => {
  let body = '';
  for await (const part of request) body += part;
  const say = (value, status = 200) => { response.writeHead(status, { 'content-type': 'application/json' }); response.end(JSON.stringify(value)); };
  const at = `${request.method} ${decodeURIComponent(request.url)}`, sent = body && JSON.parse(body);
  if (at === 'GET /users/hub[bot]') return say({ id: 7 });
  if (at === 'GET /repos/acme/hub/git/ref/heads/main') return say({ object: { sha: hub.head } });
  if (at === `GET /repos/acme/hub/contents/${AT}?ref=${hub.head}`) return hub.text ? say({ content: Buffer.from(hub.text).toString('base64') }) : say({}, 404);
  if (at === 'POST /repos/acme/hub/git/trees') { hub.tree = sent; return say({ sha: 'tree' }); }
  if (at === 'POST /repos/acme/hub/git/commits') { hub.made.push(sent); return say({ sha: `made${hub.made.length}` }); }
  if (at === 'PATCH /repos/acme/hub/git/refs/heads/main') {
    hub.updates.push(sent);
    if (hub.moves-- > 0) { hub.head = `theirs${hub.moves}`; return say({ message: 'Update is not a fast forward' }, 422); }
    if (hub.refuses) return say({ message: 'Repository rule violations found' }, 422);
    return say({});
  }
  return say({ message: `No answer for ${at}` }, 500);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
after(() => server.close());
Object.assign(process.env, { GITHUB_API_URL: `http://127.0.0.1:${server.address().port}`, GITHUB_REPOSITORY: 'acme/hub', APP_SLUG: 'hub' });
// A registry where the package has these versions. Everything else goes to the GitHub above.
const real = globalThis.fetch, held = { '1.1.0': OTHER };
globalThis.fetch = (url, options) => {
  if (!String(url).startsWith('https://ghcr.io/')) return real(url, options);
  if (String(url).includes('/token?')) return Promise.resolve(Response.json({ token: 'anybody' }));
  const digest = String(url).startsWith('https://ghcr.io/v2/acme/crewlet-translate/') && held[String(url).split('/').at(-1)];
  return Promise.resolve(digest ? Response.json({ layers: [{ digest }] }) : new Response('', { status: 404 }));
};
const { addToMain, message } = await import('../lib/github.mjs'), { added, buildable, confirmed, fresh, inTurn, ran, turned } = await import('../new-versions.mjs');
const DAY = '2027-02-01', add = (versions) => addToMain({ title: 'feat(integrations): list it', files: [{ path: AT, change: (text) => confirmed(AT, text, versions) }] });
const quiet = async (run) => { const { log } = console, said = []; console.log = (text) => said.push(text); try { return [await run(), said]; } finally { console.log = log; } };

test('only versions after the last one, none that is blocked, and the newest first', () => {
  const listing = { versions: { '1.0.0': {}, '1.2.0': {} }, blocked: { '1.10.0': 'Broken' } };
  assert.deepEqual(fresh(listing, ['0.9.0', '1.0.0', '1.1.0', '1.2.0', '1.9.0', '1.10.0', '1.11.0'], DAY), ['1.11.0', '1.9.0']);
});
test('ten a day for each integration', () => {
  const many = Array.from({ length: 30 }, (_, i) => `2.0.${i}`), nine = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`1.0.${i}`, { published: DAY }]));
  assert.deepEqual(fresh({ versions: { '1.0.0': { published: '2027-01-31' } } }, many, DAY), many.slice(20).reverse());
  assert.deepEqual(fresh({ versions: nine }, many, DAY), ['2.0.29']);
  assert.deepEqual(fresh({ versions: { ...nine, '1.1.0': { published: DAY } } }, many, DAY), []);
});
test('adds versions in their order and leaves the rest of the file', () => {
  const { versions } = parseListing(added(AT, LISTING, { '1.10.0': DIGEST, '1.1.0': OTHER }, DAY));
  assert.deepEqual(versions, { '1.0.0': { published: '2027-01-12', digest: DIGEST }, '1.1.0': { published: DAY, digest: OTHER }, '1.10.0': { published: DAY, digest: DIGEST } });
  assert.deepEqual(Object.keys(versions), versionsOf({ versions }));
});
test('a listed version keeps its digest', () => assert.equal(added(AT, LISTING, { '1.0.0': OTHER }, DAY), undefined));
test('a digest that is none is refused', () => assert.throws(() => added(AT, LISTING, { '1.1.0': 'sha256:abc' }, DAY), /digest/));

test('each integration gets its turn, and a broken version stops no other', async () => {
  const asked = [], all = () => [{ file: 'a', waiting: ['1.2.0', '1.1.0', '1.0.1'], versions: {} }, { file: 'b', waiting: [], versions: {} }, { file: 'c', waiting: ['3.0.0'], versions: { '3.0.1': DIGEST } }];
  await quiet(() => inTurn(all(), async ({ file }, version) => { asked.push(`${file} ${version}`); if (version === '1.2.0') throw new Error('broken'); }, () => false));
  assert.deepEqual(asked, ['a 1.2.0', 'c 3.0.0', 'a 1.1.0', 'a 1.0.1']);
  const [, said] = await quiet(() => inTurn(all(), async () => assert.fail('There is no time left.'), () => true));
  assert.equal(said.filter((text) => /no time for/.test(text)).length, 4);
  assert.match(said.find((text) => text.includes('3.0.0')), /stays out/);
  assert.deepEqual([0, 1, 2, 3].map((run) => turned(['a', 'b', 'c'], run).join('')), ['abc', 'bca', 'cab', 'abc']);
});
test('a program is ended with everything it started', async () => {
  const { ok, said } = await ran('sh', ['-c', 'sleep 30 & echo $!; wait'], { cwd: '.', limit: 300 });
  assert.equal(ok, false);
  assert.throws(() => process.kill(Number(said.split('\n')[0]), 0), /ESRCH/);
});

const one = { file: 'integrations/acme/one.yaml', versions: { '1.0.0': DIGEST } }, two = { file: 'integrations/acme/two.yaml', versions: { '1.0.0': DIGEST } }, three = { file: 'integrations/b/three.yaml', versions: { '1.0.0': DIGEST } };
test('two that only work apart are never both added', async () => {
  const [kept] = await quiet(() => buildable([one, two, three], (found) => !(found.includes(one) && found.includes(two)), () => false));
  assert.equal(kept.length, 2);
  assert.ok(kept.includes(three));
});
test('a website that is broken already ends the run', () => assert.rejects(() => buildable([one], () => false, () => false), /as it is/));

test('text from a package starts no command', () => assert.doesNotMatch(message('a\r::add-mask::true\n::stop-commands::x'), /[\r\n]/));

test('writes one signed-off commit on top of main, and never by force', async () => {
  assert.equal(await add({ '1.1.0': OTHER }), 'made1');
  assert.deepEqual(hub.made[0].parents, ['start']);
  assert.match(hub.made[0].message, /\n\nSigned-off-by: hub\[bot\] <7\+hub\[bot\]@users\.noreply\.github\.com>$/);
  assert.deepEqual(hub.updates, [{ sha: 'made1', force: false }]);
  assert.match(hub.tree.tree[0].content, /1\.1\.0/);
});
test('starts again when main moved, from what main has by then', async () => {
  hub.moves = 2;
  assert.equal(await add({ '1.1.0': OTHER }), 'made3');
  assert.deepEqual(hub.made.map(({ parents }) => parents[0]), ['start', 'theirs1', 'theirs0']);
});
test('stops when the rule on main refuses it', async () => {
  hub.refuses = true;
  await assert.rejects(add({ '1.1.0': OTHER }), /rule violations/);
  assert.equal(hub.updates.length, 1);
});
for (const [what, prepare, versions = { '1.1.0': OTHER }] of [
  ['the version was blocked meanwhile', () => { hub.text = `${LISTING}blocked:\n  1.1.0: Broken\n`; }],
  ['the listing was taken away meanwhile', () => { hub.text = undefined; }],
  ['the listing has another package by now', () => { hub.text = LISTING.replace('ghcr.io/acme/crewlet-translate', 'ghcr.io/acme/other'); }],
  ['the registry has another digest', () => {}, { '1.1.0': DIGEST }],
  ['the registry has no such version', () => {}, { '1.3.0': OTHER }],
  ['the listing is broken', () => { hub.text = 'a: [\n'; }],
]) {
  test(`writes nothing when ${what}`, async () => {
    prepare();
    assert.equal((await quiet(() => add(versions)))[0], undefined);
    assert.equal(hub.made.length, 0);
  });
}
