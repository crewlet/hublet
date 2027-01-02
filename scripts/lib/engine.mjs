// Has the engine itself read packages, with the command it has for a folder of listed ones.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './listing.mjs';
import { writeCatalog } from './catalog.mjs';

/**
 * Fetches each version and reads it as an engine does before it installs one. `listings` holds {name, package, versions} of one publisher,
 * since the command tells packages apart by their own name alone. Gives back what the engine says is wrong, or nothing.
 */
export const engineProblem = (publisher, listings, timeout = 25 * 60_000) => {
  const folder = path.join('.check', publisher), at = path.join(ROOT, folder);
  fs.rmSync(at, { recursive: true, force: true });
  writeCatalog(at, listings.map((it) => ({ ...it, publisher })));
  const run = spawnSync(path.join(ROOT, 'scripts/crewlet.sh'), ['module', 'catalog', folder], { cwd: ROOT, encoding: 'utf8', timeout, maxBuffer: 16 * 1024 * 1024 });
  if (run.status === 0) return undefined;
  // What Docker says while it fetches the image is no word of the engine's.
  const said = `${run.stdout ?? ''}\n${run.stderr ?? ''}`.split('\n').filter((line) => line.trim() && !/^(main: Pulling|Digest: |Status: |[0-9a-f]{12}: |ghcr\.io\/crewlet\/crewlet:main$)/.test(line)).join('\n');
  return said || `The engine's check ended without a word (${run.error?.message ?? run.signal ?? run.status}).`;
};
