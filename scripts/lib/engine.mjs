// Has the engine itself read packages, with the command it has for a folder of listed ones.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './listing.mjs';

/**
 * Fetches each version and reads it as an engine does before it installs one. `listings` holds {name, package, versions} of one publisher,
 * since the command tells packages apart by their own name alone. Gives back what the engine says is wrong, or nothing.
 */
export const engineProblem = (publisher, listings) => {
  const folder = path.join('.check', publisher), at = path.join(ROOT, folder);
  fs.rmSync(at, { recursive: true, force: true });
  fs.mkdirSync(at, { recursive: true });
  for (const { name, package: source, versions } of listings) {
    const rows = Object.entries(versions).map(([version, { published, digest }]) => `  ${version}:\n    published: ${published}\n    digest: "${digest}"\n`);
    fs.writeFileSync(path.join(at, `${name}.yaml`), `publisher: ${publisher}\nsource: ${source}\nversions:\n${rows.join('')}`);
  }
  const run = spawnSync(path.join(ROOT, 'scripts/crewlet.sh'), ['module', 'store', folder], { cwd: ROOT, encoding: 'utf8', timeout: 25 * 60_000, maxBuffer: 16 * 1024 * 1024 });
  if (run.status === 0) return undefined;
  // What Docker says while it fetches the image is no word of the engine's.
  const said = `${run.stdout ?? ''}\n${run.stderr ?? ''}`.split('\n').filter((line) => line.trim() && !/^(main: Pulling|Digest: |Status: |[0-9a-f]{12}: |ghcr\.io\/crewlet\/crewlet:main$)/.test(line)).join('\n');
  return said || `The engine's check ended without a word (${run.error?.message ?? run.signal ?? run.status}).`;
};
