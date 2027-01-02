import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { files, readListing, ROOT } from '../lib/listing.mjs';

/** Runs the action's script in a repository with one integration. Docker is a stand-in that only says what it was asked. */
const publish = (t, { repository = 'Acme/crewlet-Translate', at = '', folder = at, version = '1.2.0', ...env } = {}) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'publish-')), bin = path.join(root, 'bin'), work = path.join(root, 'work');
  t.after(() => fs.rmSync(root, { recursive: true }));
  fs.mkdirSync(bin);
  fs.mkdirSync(path.join(work, at), { recursive: true });
  fs.writeFileSync(path.join(work, at, 'module.yaml'), `format: 1\nname: acme_translate\nversion: ${version}\n`);
  fs.writeFileSync(path.join(bin, 'docker'), '#!/bin/sh\nwhile [ "$1" != module ]; do shift; done\necho "$@"\n', { mode: 0o755 });
  const { status, stdout } = spawnSync(path.join(ROOT, 'scripts/publish.sh'), { encoding: 'utf8', env: { PATH: `${bin}:${process.env.PATH}`, GITHUB_WORKSPACE: work, GITHUB_REPOSITORY: repository, FOLDER: folder, ...env } });
  return { ok: status === 0, said: stdout.trim() };
};
const tag = (name) => ({ GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: name });

const TOP = 'ghcr.io/acme/crewlet-translate';
for (const [what, at, folder, address] of [['at the top', '', '', TOP], ['in a folder', 'integrations/Translate', 'integrations/Translate', `${TOP}/translate`], ['in a folder written another way', 'integrations/translate', './integrations/translate/', `${TOP}/translate`]])
  test(`publishes to the address its repository gives it, ${what}`, (t) => assert.deepEqual(publish(t, { at, folder }), { ok: true, said: `module push . ${address}` }));

test('our own packages follow the same rule', () => {
  for (const file of files()) {
    const { package: address, repository, folder } = readListing(file);
    assert.equal(address, `ghcr.io/${[repository, folder && path.basename(folder)].filter(Boolean).join('/')}`.toLowerCase(), file);
  }
});

for (const [name, version] of [['v1.2.0', '1.2.0'], ['1.2.0', '1.2.0'], ['translate-v1.2.0', '1.2.0'], ['v1.2.0-rc.1', '1.2.0-rc.1'], ['v1.2.0', '"1.2.0" # the newest']])
  test(`the tag ${name} publishes version ${version}`, (t) => assert.match(publish(t, { version, ...tag(name) }).said, new RegExp(`^module push \\. ghcr\\.io/acme/crewlet-translate:${/[\d.]+(-rc\.1)?/.exec(version)[0].replaceAll('.', '\\.')}$`)));

for (const [what, given] of [
  ['a tag of another version', tag('v1.3.0')],
  ['a tag without a version', tag('v1')],
  ['a folder that is not there', { folder: 'elsewhere' }],
  ['a folder without an integration', { at: 'integrations/translate', folder: 'integrations' }],
]) test(`refuses ${what}`, (t) => { const { ok, said } = publish(t, given); assert.ok(!ok); assert.match(said, /^::error::/); });

test('only checks when told to', (t) => assert.match(publish(t, { CHECK: 'true' }).said, / -check$/));

test('the README and the website show one workflow', () => assert.ok(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').includes(`\`\`\`yaml\n${fs.readFileSync(path.join(ROOT, 'site/src/pages/publish/samples/publish.yml'), 'utf8')}\`\`\`\n`)));
