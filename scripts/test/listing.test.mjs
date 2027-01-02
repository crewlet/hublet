import assert from 'node:assert/strict';
import test from 'node:test';
import { files, newListing, parseListing, problemsOf, readListing, versionsOf, withVersions } from '../lib/listing.mjs';

const DIGEST = `sha256:${'a'.repeat(64)}`;
const good = () => ({ package: 'ghcr.io/acme/crewlet-translate', repository: 'Acme/crewlet-translate', ids: { owner: 1, repository: 2 }, versions: { '1.0.0': { published: '2027-01-12', digest: DIGEST } } });
const AT = 'integrations/acme/acme_translate.yaml';

test('every listing here is in order', () => {
  for (const file of files()) assert.deepEqual(problemsOf(file, readListing(file)), [], file);
});

test('a good listing has nothing wrong with it', () => assert.deepEqual(problemsOf(AT, good()), []));

for (const [what, change, at = AT] of [
  ['another account\'s package', (l) => { l.package = 'ghcr.io/other/crewlet-translate'; }],
  ['another account\'s repository', (l) => { l.repository = 'other/crewlet-translate'; }],
  ['another registry', (l) => { l.package = 'docker.io/acme/crewlet-translate'; }],
  ['a version in the address', (l) => { l.package += ':1.0.0'; }],
  ['a path that leaves the repository', (l) => { l.folder = '../secrets'; }],
  ['a repository that is a path', (l) => { l.repository = 'acme/..'; }],
  ['a digest that is none', (l) => { l.versions['1.0.0'].digest = 'sha256:abc'; }],
  ['a day that is none', (l) => { l.versions['1.0.0'].published = '2027-02-30'; }],
  ['a version that is none', (l) => { l.versions['1.0'] = l.versions['1.0.0']; }],
  ['a change of two lines', (l) => { l.versions['1.0.0'].changes = ['one\ntwo']; }],
  ['a key nothing reads', (l) => { l.verified = true; }],
  ['a blocked version without a reason', (l) => { l.blocked = { '1.1.0': null }; }],
  ['a version that is listed and blocked', (l) => { l.blocked = { '1.0.0': 'Broken' }; }],
  ['blocked versions as a list', (l) => { l.blocked = ['1.1.0']; }],
  ['no numbers', (l) => { delete l.ids; }],
  ['no versions', (l) => { l.versions = {}; }],
  ['a file outside its account', () => {}, 'integrations/other/acme_translate.yaml'],
  ['a name in capitals', () => {}, 'integrations/acme/Translate.yaml'],
  ['a folder too deep', () => {}, 'integrations/acme/more/acme_translate.yaml'],
]) {
  test(`refuses ${what}`, () => { const listing = good(); change(listing); assert.notEqual(problemsOf(at, listing).length, 0); });
}

test('refuses an account whose page is one of the website\'s own', () => {
  const listing = { ...good(), package: 'ghcr.io/publish/crewlet-translate', repository: 'publish/crewlet-translate' };
  assert.match(problemsOf('integrations/publish/acme_translate.yaml', listing).join(), /website uses/);
});

test('a new listing reads back as it was given', () => assert.deepEqual(parseListing(newListing(good())), good()));

test('new versions come last, and what a person wrote stays', () => {
  const text = `${newListing(good())}    # a note\n    changes:\n      - First\n`, more = withVersions(text, { '1.1.0': { published: '2027-02-01', digest: DIGEST }, '1.0.0': { published: '2030-01-01', digest: `sha256:${'b'.repeat(64)}` } });
  const listing = parseListing(more);
  assert.deepEqual(versionsOf(listing), ['1.0.0', '1.1.0']);
  assert.deepEqual(listing.versions['1.0.0'], { published: '2027-01-12', digest: DIGEST, changes: ['First'] });
  assert.match(more, /# a note/);
});

test('YAML that points at itself is refused', () => assert.throws(() => parseListing('a: &a [1]\nb: [*a, *a]\n')));
