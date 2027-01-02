// Checks the files under integrations/. With `--since <commit>`, only what changed since then, so one new version costs one download.
import { spawnSync } from 'node:child_process';
import { files, parseListing, partsOf, problemsOf, readListing, takenBy } from './lib/listing.mjs';
import { engineProblem } from './lib/engine.mjs';
import { logoProblem, readPackage } from './lib/package.mjs';
import { open } from './lib/registry.mjs';

/** Text from outside, as the message of a command to the runner. Each of these three would end it, and start another. */
const message = (text) => String(text).replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');

const at = process.argv.indexOf('--since'), since = at > 0 ? process.argv[at + 1] : undefined;
const wrong = [];
const fail = (file, text) => { wrong.push(text); console.log(process.env.GITHUB_ACTIONS ? `::error file=${file}::${message(text)}` : `${file}: ${text}`); };

/** The listing as it was, or nothing for a new one. */
const before = (file) => {
  const shown = since ? spawnSync('git', ['show', `${since}:${file}`], { encoding: 'utf8' }) : undefined;
  return shown?.status === 0 ? parseListing(shown.stdout) : undefined;
};

const toRead = new Map();
let versions = 0;
for (const file of files()) {
  let listing;
  try { listing = readListing(file); } catch (error) { fail(file, error.message); continue; }
  const problems = problemsOf(file, listing), other = problems.length ? undefined : takenBy(file);
  if (other) problems.push(`${other} has the same name. Crewlet tells packages apart by their name alone, so each name can be listed once.`);
  for (const problem of problems) fail(file, problem);
  if (problems.length) continue;
  const was = before(file), moved = was && was.package !== listing.package, fresh = {};
  for (const [version, { digest }] of Object.entries(was?.versions ?? {})) {
    if (listing.versions[version] && listing.versions[version].digest !== digest) fail(file, `${version} has another digest than before. A listed version never changes: publish a new one.`);
  }
  for (const [version, it] of Object.entries(listing.versions)) if (moved || !was?.versions?.[version]) fresh[version] = it;
  if (!Object.keys(fresh).length) continue;
  const registry = await open(listing.package).catch((error) => fail(file, error.message));
  if (!registry) continue;
  let good = true;
  for (const [version, { digest }] of Object.entries(fresh)) {
    try {
      const published = await registry.digest(version);
      if (published !== digest) throw new Error(`${version} has the digest ${published} at the registry, and another one here.`);
      const problem = logoProblem(readPackage(await registry.file(digest)).logo);
      if (problem) throw new Error(`${version}: ${problem}`);
      versions++;
    } catch (error) { good = false; fail(file, error.message); }
  }
  const { publisher, name } = partsOf(file);
  if (good) toRead.set(publisher, [...(toRead.get(publisher) ?? []), { name, package: listing.package, versions: fresh }]);
}

for (const [publisher, listings] of toRead) {
  const problem = engineProblem(publisher, listings);
  if (problem) fail(`integrations/${publisher}`, problem);
}
console.log(wrong.length ? `${wrong.length} to fix.` : `All ${files().length} listings are fine. Read ${versions} ${versions === 1 ? 'version' : 'versions'}.`);
process.exit(wrong.length ? 1 : 0);
