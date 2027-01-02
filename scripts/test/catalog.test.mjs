import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { files, parseListing, partsOf, publisherOf, readListing, ROOT, takenBy } from '../lib/listing.mjs';
import { writeCatalog } from '../lib/catalog.mjs';

const empty = (t) => { const at = fs.mkdtempSync(path.join(os.tmpdir(), 'hublet-')); t.after(() => fs.rmSync(at, { recursive: true })); return at; };
const DIGEST = `sha256:${'a'.repeat(64)}`;

test('everything listed reaches the folder that Crewlet reads, and nothing else', (t) => {
  const at = empty(t), run = spawnSync(process.execPath, [path.join(ROOT, 'scripts/store.mjs'), at], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(fs.readdirSync(at).sort(), files().map((file) => `${partsOf(file).name}.yaml`).sort());
  for (const file of files()) {
    const listing = readListing(file), { publisher, source, versions, ...more } = parseListing(fs.readFileSync(path.join(at, `${partsOf(file).name}.yaml`), 'utf8'));
    assert.deepEqual({ publisher, source, more }, { publisher: publisherOf(listing), source: listing.package, more: {} });
    assert.deepEqual(versions, Object.fromEntries(Object.entries(listing.versions).map(([version, { published, digest }]) => [version, { published, digest }])));
  }
});

// Crewlet refuses a key it doesn't know, and reads a day only where it isn't in quotes.
test('a file holds what Crewlet reads, in the way it reads it', (t) => {
  const at = empty(t);
  writeCatalog(at, [{ name: 'acme_translate', publisher: 'null', package: 'ghcr.io/null/translate', versions: { '1.0.0': { published: '2027-01-12', digest: DIGEST, changes: ['First'] } } }]);
  assert.equal(fs.readFileSync(path.join(at, 'acme_translate.yaml'), 'utf8'), `publisher: "null"\nsource: ghcr.io/null/translate\nversions:\n  1.0.0:\n    published: 2027-01-12\n    digest: ${DIGEST}\n`);
});

test('two packages of one name, or a folder with something in it, are refused', (t) => {
  const at = empty(t), one = { name: 'translate', publisher: 'Acme', package: 'ghcr.io/acme/translate', versions: {} };
  assert.throws(() => writeCatalog(at, [one, { ...one, publisher: 'Other' }]), /EEXIST/);
  assert.throws(() => writeCatalog(at, [one]), /isn't empty/);
});

test('a name belongs to the first listing that has it', () => {
  const all = ['integrations/acme/translate.yaml', 'integrations/acme/weather.yaml', 'integrations/other/translate.yaml'];
  assert.equal(takenBy('integrations/other/translate.yaml', all), 'integrations/acme/translate.yaml');
  assert.equal(takenBy('integrations/new/translate.yaml', all), 'integrations/acme/translate.yaml');
  assert.equal(takenBy('integrations/acme/weather.yaml', all), undefined);
  for (const file of files()) assert.equal(takenBy(file), undefined, file);
});

test('people read the account as it is written on GitHub', () => {
  assert.equal(publisherOf({ repository: 'AcmeInc/translate' }), 'AcmeInc');
  assert.equal(publisherOf({ repository: 'crewlet/integrations' }), 'Crewlet');
});
