// New versions of what is listed, in two halves that never run in one job. The first may change nothing:
//   read <result.json>    asks the registry for every listing, and has the engine read each version that isn't listed yet.
//   build <result.json>   builds the website with them, and keeps those it can be built with.
// The second opens no package:
//   write <result.json>   adds them to main, in one commit.
// One author's packages may never stop another's, so each step leaves out what fails, and goes on.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { engineProblem } from './lib/engine.mjs';
import { addToMain, call, here, show, warn } from './lib/github.mjs';
import { files, parseListing, partsOf, problemsOf, readListing, ROOT, versionsOf, withVersions } from './lib/listing.mjs';
import { logoProblem, readPackage } from './lib/package.mjs';
import { byVersion, DIGEST, open, VERSION } from './lib/registry.mjs';

const [, , half, file] = process.argv;
const AT_ONCE = 8, MINUTE = 60_000;
/** The most of one integration in a day. Every version that is listed is read again for each new list. */
const A_DAY = 10;
const UNTIL = Date.now() + 25 * MINUTE, late = () => Date.now() > UNTIL;
/** All of them, beginning with another one each time, so that slow packages can't always use up the time. */
export const turned = (all, run = Math.floor(Date.now() / (15 * MINUTE))) => { const from = all.length ? run % all.length : 0; return [...all.slice(from), ...all.slice(0, from)]; };
const today = () => new Date().toISOString().slice(0, 10);
const named = ({ file: at, versions }) => `${at.slice('integrations/'.length, -'.yaml'.length)} ${Object.keys(versions).sort(byVersion).join(', ')}`;

/** What may be added now: newer than the last one listed, blocked by nobody, and the newest first, which may repair the others. */
export const fresh = (listing, published, day = today()) => {
  const last = versionsOf(listing).at(-1), room = A_DAY - Object.values(listing.versions).filter((it) => it.published === day).length;
  return published.filter((version) => byVersion(version, last) > 0 && !Object.hasOwn(listing.blocked ?? {}, version)).sort(byVersion).reverse().slice(0, Math.max(0, room));
};

const look = async (at) => {
  const listing = readListing(at), repository = await call('GET', `/repos/${listing.repository}`, undefined, { missing: null });
  // An account that was given up can be taken by somebody else, whose repository has another number.
  if (repository?.id !== listing.ids.repository || repository?.owner.id !== listing.ids.owner) throw new Error(`${listing.repository} isn't the repository it was when it was listed.`);
  const registry = await open(listing.package);
  return { file: at, listing, registry, waiting: fresh(listing, await registry.versions()), versions: {} };
};

/** Why a version can't be added, or nothing. The engine goes first: it has limits for everything in a package. */
const problemOf = async ({ file: at, listing, registry }, version, digest) => {
  const { publisher, name } = partsOf(at);
  return engineProblem(publisher, [{ name, package: listing.package, versions: { [version]: { published: today(), digest } } }], 3 * MINUTE) ?? logoProblem(readPackage(await registry.file(digest)).logo);
};

/** One version of each in turn. */
export const inTurn = async (all, check, isLate = late) => {
  for (let left = all; left.length; left = left.filter(({ waiting }) => waiting.length)) {
    for (const it of left) {
      const version = it.waiting.shift();
      if (version === undefined) continue;
      if (isLate()) { warn(`${it.file}: there was no time for ${version}. ${Object.keys(it.versions).length ? 'It stays out, since a newer one is added.' : 'The next run tries it again.'}`); continue; }
      const problem = await check(it, version).catch((error) => error.message);
      if (problem) warn(`${it.file}: ${version} isn't added. ${problem}`);
    }
  }
};

const read = async () => {
  const waiting = files(), seen = [];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let at = waiting.shift(); at; at = waiting.shift()) try { if (late()) throw new Error('There was no time for it.'); seen.push(await look(at)); } catch (error) { warn(`${at}: ${error.message}`); }
  }));
  await inTurn(turned(seen.sort((a, b) => a.file.localeCompare(b.file, 'en'))), async (it, version) => {
    const digest = await it.registry.digest(version), problem = await problemOf(it, version, digest);
    if (!problem) it.versions[version] = digest;
    return problem;
  });
  return seen.filter(({ versions }) => Object.keys(versions).length).map(({ file: at, versions }) => ({ file: at, versions }));
};

/** A listing's text with these versions, or nothing if none of them is left to add. */
export const added = (at, text, versions, day = today()) => {
  const left = fresh(parseListing(text), Object.keys(versions), day).sort(byVersion);
  if (!left.length) return undefined;
  const after = withVersions(text, Object.fromEntries(left.map((version) => [version, { published: day, digest: versions[version] }]))), wrong = problemsOf(at, parseListing(after));
  if (wrong.length) throw new Error(wrong.join(' '));
  return after;
};

/** Runs a program, and ends it with everything it started when its time is up. */
export const ran = (command, args, { cwd, limit }) => new Promise((done) => {
  const child = spawn(command, args, { cwd, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let said = '';
  for (const stream of [child.stdout, child.stderr]) stream.setEncoding('utf8').on('data', (part) => { said = (said + part).slice(-4000); });
  const end = setTimeout(() => { said += '\nIt took too long.'; process.kill(-child.pid, 'SIGKILL'); }, limit);
  child.on('error', (error) => { clearTimeout(end); done({ ok: false, said: error.message }); });
  child.on('close', (status) => { clearTimeout(end); done({ ok: status === 0, said }); });
});

/** Whether the website can be built with these, well within the time that `deploy` has. The folder is as it was afterwards. */
const builds = async (found) => {
  const before = found.map(({ file: at }) => [path.join(ROOT, at), fs.readFileSync(path.join(ROOT, at), 'utf8')]);
  try {
    for (const [i, { file: at, versions }] of found.entries()) fs.writeFileSync(before[i][0], added(at, before[i][1], versions));
    const { ok, said } = await ran('npm', ['run', 'build'], { cwd: path.join(ROOT, 'site'), limit: 5 * MINUTE });
    if (!ok) show(said);
    return ok;
  } finally { for (const [at, text] of before) fs.writeFileSync(at, text); }
};

/** Those the website can be built with, all together. */
export const buildable = async (found, works = builds, isLate = late) => {
  if (!found.length || await works(found)) return found;
  if (!await works([])) throw new Error("The website can't be built as it is, so nothing is added.");
  const kept = [];
  for (const it of turned(found)) {
    if (isLate()) warn(`${named(it)} waits for the next run.`);
    else if (await works([...kept, it])) kept.push(it);
    else warn(`${named(it)} isn't added: the website can't be built with it.`);
  }
  return kept;
};

/** The same, from what main has by now. The first half had packages in its hands, so the registry is asked again what each version is. */
export const confirmed = async (at, text, versions) => {
  try {
    const registry = await open(parseListing(text).package), same = {};
    for (const [version, digest] of Object.entries(versions)) {
      if (await registry.digest(version) === digest) same[version] = digest;
      else warn(`${at}: ${version} isn't added. The registry has something else there by now.`);
    }
    return added(at, text, same);
  } catch (error) { warn(`${at}: ${error.message}`); return undefined; }
};

const write = async (result) => {
  const known = new Set(files()), formed = (versions) => Object.fromEntries(Object.entries(versions).filter(([version, digest]) => VERSION.test(version) && typeof digest === 'string' && DIGEST.test(digest)));
  const found = result.filter(({ file: at }) => known.has(at)).map(({ file: at, versions }) => ({ file: at, versions: formed(versions) })).filter(({ versions }) => Object.keys(versions).length);
  if (!found.length) return console.log('None of it is listed here anymore.');
  const one = `feat(integrations): list ${found.length === 1 ? named(found[0]) : ''}`, title = found.length === 1 && one.length <= 72 ? one : 'feat(integrations): list new versions';
  const sha = await addToMain({ title, files: found.map(({ file: at, versions }) => ({ path: at, change: (text) => confirmed(at, text, versions) })) });
  return console.log(sha ? `https://github.com/${here()}/commit/${sha}` : 'There is nothing left to add.');
};

const result = () => JSON.parse(fs.readFileSync(file, 'utf8'));
if (half === 'write') await write(result());
else if (half === 'read' || half === 'build') {
  const found = half === 'read' ? await read() : await buildable(result());
  fs.writeFileSync(file, JSON.stringify(found));
  console.log(found.map(named).join('\n') || 'Nothing new.');
}
