import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { ROOT } from '../lib/listing.mjs';

/** What scripts/changed.sh says after a commit that `change` makes to a repository with two modules and the SDK. */
const changed = (t, change, since = ['HEAD^']) => {
  const at = fs.mkdtempSync(path.join(os.tmpdir(), 'changed-'));
  t.after(() => fs.rmSync(at, { recursive: true }));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: at, stdio: 'ignore' });
  const write = (file) => { fs.mkdirSync(path.join(at, path.dirname(file)), { recursive: true }); fs.writeFileSync(path.join(at, file), 'x'); };
  const commit = () => { git('add', '-A'); git('commit', '-m', 'test'); };
  git('init');
  ['modules/slack/main.go', 'modules/expo/main.go', 'sdk/go/sdk.go', 'README.md'].forEach(write);
  commit();
  change(write, at);
  commit();
  const { status, stdout } = spawnSync('bash', [path.join(ROOT, 'scripts/changed.sh'), ...since], { cwd: at, encoding: 'utf8', env: { PATH: process.env.PATH } });
  if (status) return { refused: stdout.trim() };
  const { sdk, touched, modules } = Object.fromEntries(stdout.trim().split('\n').map((line) => line.split(/=(.*)/s).slice(0, 2)));
  return { sdk: sdk === 'true', touched: JSON.parse(touched), modules: JSON.parse(modules) };
};
const none = { sdk: false, touched: [], modules: [] }, all = ['expo', 'slack'];

for (const [what, file, found] of [
  ['one module', 'modules/slack/main_test.go', { touched: ['slack'], modules: ['slack'] }],
  ['a file name with special characters', 'modules/slack/testdata/caf\u00e9 "1".json', { touched: ['slack'], modules: ['slack'] }],
  ['a file name over two lines', 'modules/slack/testdata/a\nb', { touched: ['slack'], modules: ['slack'] }],
  ['the SDK', 'sdk/go/\u00e9.go', { sdk: true }],
  ['a document', 'docs/modules/slack/x.md', {}],
  ['the checks themselves', 'scripts/changed.sh', { sdk: true, modules: all }],
]) test(`finds ${what}`, (t) => assert.deepEqual(changed(t, (write) => write(file)), { ...none, ...found }));

test('a module that is gone has nothing to check', (t) => assert.deepEqual(changed(t, (write, at) => fs.rmSync(path.join(at, 'modules/slack'), { recursive: true })), none));
test('checks everything without a commit to begin at', (t) => assert.deepEqual(changed(t, (write) => write('README.txt'), []), { sdk: true, touched: [], modules: all }));

for (const [what, change] of [
  ['a folder with a blank in its name', (write) => write('modules/ slack/main.go')],
  ['a folder in capitals', (write) => write('modules/Slack2/main.go')],
  ['a file beside the modules', (write) => write('modules/go.work')],
  ['a link', (write, at) => fs.symlinkSync('slack', path.join(at, 'modules/link'))],
]) test(`refuses ${what}`, (t) => assert.match(changed(t, change).refused, /^::error::modules\//));
