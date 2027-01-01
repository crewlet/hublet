// New versions of what is listed, in two halves like a submission:
//   read <result.json>    asks the registry for every listing and compares what it finds with the version listed last.
//   write <result.json>   brings the one pull request of each integration up to date.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { call, here, propose, pullFrom, putFile, quoted } from './lib/github.mjs';
import { files, parseListing, problemsOf, readListing, ROOT, versionsOf, withVersions } from './lib/listing.mjs';
import { hostsOf, readPackage } from './lib/package.mjs';
import { byVersion, DIGEST, open, VERSION } from './lib/registry.mjs';

const [, , half, file] = process.argv;
const AT_ONCE = 8;
/** More than this in one go is no release, and a person should look at the package first. */
const MOST = 20;
const warn = (text) => console.log(`::warning::${text.replaceAll('%', '%25').replaceAll('\n', '%0A')}`);
const line = (value) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);

/** What a version says differently in the things a company relies on when it says yes. */
export const differences = (before, after) => {
  const out = [], sum = (text) => createHash('sha256').update(text).digest('hex');
  for (const key of ['title', 'summary', 'category']) if (line(before.definition[key]) !== line(after.definition[key])) out.push(`${key}: ${line(before.definition[key])} -> ${line(after.definition[key])}`);
  if (sum(before.logo) !== sum(after.logo)) out.push('logo: changed');
  const had = new Set(hostsOf(before)), has = new Set(hostsOf(after));
  for (const host of has) if (!had.has(host)) out.push(`new host: ${line(host)}`);
  for (const host of had) if (!has.has(host)) out.push(`host gone: ${line(host)}`);
  return out;
};

const look = async (at) => {
  const listing = readListing(at), last = versionsOf(listing).at(-1);
  const repository = await call('GET', `/repos/${listing.repository}`, undefined, { missing: null });
  // An account that was given up can be taken by somebody else, whose repository has another number.
  if (repository?.id !== listing.ids.repository || repository?.owner.id !== listing.ids.owner) throw new Error(`${listing.repository} isn't the repository it was when it was listed.`);
  const registry = await open(listing.package), found = (await registry.versions()).filter((version) => byVersion(version, last) > 0);
  if (!found.length) return undefined;
  if (found.length > MOST) throw new Error(`${found.length} new versions at once.`);
  const digests = Object.fromEntries(await Promise.all(found.map(async (version) => [version, await registry.digest(version)])));
  const [before, after] = await Promise.all([listing.versions[last].digest, digests[found.at(-1)]].map(async (digest) => readPackage(await registry.file(digest))));
  return { file: at, last, digests, differences: differences(before, after) };
};

const read = async () => {
  const waiting = files(), found = [];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let at = waiting.shift(); at; at = waiting.shift()) {
      // One that can't be read says nothing about the others.
      try { const it = await look(at); if (it) found.push(it); } catch (error) { warn(`${at}: ${error.message}`); }
    }
  }));
  return found.sort((a, b) => a.file.localeCompare(b.file, 'en'));
};

const write = async (found) => {
  const known = new Set(files()), today = new Date().toISOString().slice(0, 10);
  for (const { file: at, last, digests, differences: changed } of found) {
    if (!known.has(at) || !Object.entries(digests).every(([version, digest]) => VERSION.test(version) && DIGEST.test(digest))) throw new Error('The result of the first half is not about our listings.');
    const id = at.slice('integrations/'.length, -'.yaml'.length), newest = Object.keys(digests).sort(byVersion).at(-1), branch = `versions/${id}`, title = `feat(integrations): list ${id} ${newest}`;
    const pull = await pullFrom(branch), open = pull?.state === 'open';
    // A person who closed it without merging has said no to this version.
    if (pull && pull.title === title && (open || !pull.merged_at)) continue;
    // What a person wrote into an open pull request stays.
    const theirs = open ? await call('GET', `/repos/${here()}/contents/${at}?ref=${encodeURIComponent(branch)}`, undefined, { missing: null }) : null;
    const text = withVersions(theirs ? Buffer.from(theirs.content, 'base64').toString('utf8') : fs.readFileSync(path.join(ROOT, at), 'utf8'), Object.fromEntries(Object.entries(digests).map(([version, digest]) => [version, { published: today, digest }])));
    const wrong = problemsOf(at, parseListing(text));
    if (wrong.length) { warn(`${at}: ${wrong.join(' ')}`); continue; }
    await putFile({ branch, path: at, text, message: title });
    const number = await propose({ branch, title, body: `${changed.length ? `**Look at this one.** It differs from ${last} in:\n\n${quoted(changed.join('\n'), 8000)}` : `Same title, summary, category, logo and hosts as ${last}.`}\n\nTo say what changed, add \`changes\` under the version. The Hub shows them on its Versions page.` });
    console.log(`#${number} ${title}`);
  }
};

if (half === 'read') {
  const found = await read();
  fs.writeFileSync(file, JSON.stringify(found));
  console.log(found.length ? found.map((it) => `${it.file}: ${Object.keys(it.digests).join(', ')}`).join('\n') : 'Nothing new.');
} else if (half === 'write') await write(JSON.parse(fs.readFileSync(file, 'utf8')));
