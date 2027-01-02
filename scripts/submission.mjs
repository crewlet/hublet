// A new integration, from the form to a pull request, in two halves that never run in one job:
//   read <result.json>    reads the issue and a stranger's package. Its job may change nothing.
//   write <result.json>   checks that result again, then writes the listing, the pull request and the answer. It opens no package.
// failed answers the issue when a half broke down, so nobody waits for an answer that never comes.
import fs from 'node:fs';
import path from 'node:path';
import { engineProblem } from './lib/engine.mjs';
import { readForm } from './lib/form.mjs';
import { answer, call, here, propose, pullFrom, putFile, quoted } from './lib/github.mjs';
import { fileOf, NAME, newListing, parseListing, partsOf, problemsOf, ROOT, takenBy } from './lib/listing.mjs';
import { hostsOf, logoProblem, readPackage } from './lib/package.mjs';
import { isPackage, NotPublic, open, ownerOf, packageOf } from './lib/registry.mjs';

const [, , half, file] = process.argv, issue = Number(process.env.ISSUE_NUMBER);

/** Something the author can put right. Anything else that fails is ours, and ends the run. */
class Fixable extends Error { constructor(text, said) { super(text); this.said = said; } }
const line = (value, most = 300) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, most);

/** Whether whoever sent the form belongs to the account the package is in. Only public memberships can be seen. */
const senderOf = async (owner, login) => {
  if (owner.login.toLowerCase() === login.toLowerCase()) return 'owner';
  if (owner.type !== 'Organization') return 'other';
  return await call('GET', `/orgs/${owner.login}/public_members/${encodeURIComponent(login)}`, undefined, { missing: false }) ? 'member' : 'unknown';
};

const read = async () => {
  const form = readForm(process.env.ISSUE_BODY);
  if (form.problems) throw new Fixable(form.problems.join('\n- '));
  const repository = await call('GET', `/repos/${form.repository}`, undefined, { missing: null });
  if (!repository || repository.private) throw new Fixable(`There is no public repository at \`${form.repository}\`.`);
  const address = packageOf(repository.full_name, form.folder), publisher = ownerOf(address);
  if (!isPackage(address)) throw new Fixable(`GitHub can't keep a package at \`${address}\`. Name the ${form.folder ? 'folder' : 'repository'} with letters, digits and single hyphens.`);
  let registry, version, digest, held;
  try {
    registry = await open(address);
    version = (await registry.versions()).at(-1);
    if (!version) throw new Fixable(`\`${address}\` has no finished version. A version is three numbers, such as \`1.0.0\`.`);
    digest = await registry.digest(version);
    held = readPackage(await registry.file(digest));
  } catch (error) {
    if (error instanceof Fixable) throw error;
    if (error instanceof NotPublic) throw new Fixable(`There is no public package at \`${address}\`. [Publish it](https://hub.crewlet.com/publish#publish) from this repository first. If you did, check the folder in the form, and that the package is public.`);
    throw new Fixable(`The package at \`${address}\` can't be read. [Publish it](https://hub.crewlet.com/publish#publish) again, as a new version.`, error.message);
  }
  const { definition: said, products } = held, name = said?.name;
  if (!NAME.test(name ?? '')) throw new Fixable("The name in `module.yaml` has to be small letters, digits and single underscores, and 40 characters at most.");
  const logo = logoProblem(held.logo);
  if (logo) throw new Fixable(logo);
  const listing = { package: address, repository: repository.full_name, folder: form.folder, ids: { owner: repository.owner.id, repository: repository.id }, versions: { [version]: { published: new Date().toISOString().slice(0, 10), digest } } };
  const at = fileOf(publisher, name), wrong = problemsOf(at, JSON.parse(JSON.stringify(listing)));
  if (wrong.length) throw new Fixable(wrong.join('\n- '));
  if (fs.existsSync(path.join(ROOT, at))) throw new Fixable(`\`${publisher}/${name}\` is listed already. New versions are added automatically, so there is nothing to send.`);
  const other = takenBy(at);
  if (other) throw new Fixable(`The name \`${name}\` is taken by \`${partsOf(other).publisher}/${name}\`. Give yours another \`name\` in \`module.yaml\`, publish a new version, then edit this issue to start the check again.`);
  const problem = engineProblem(publisher, [{ name, package: address, versions: listing.versions }]);
  if (problem) throw new Fixable("Crewlet can't use this package yet. Fix what it says below and publish a new version, then edit this issue to start the check again.", problem);
  const tools = [said, ...Object.values(products)].flatMap((part) => Object.entries(part.tools ?? {}).map(([tool, it]) => `  ${tool}: ${line(it?.about, 160)}`));
  return { publisher, name, listing, sender: await senderOf(repository.owner, process.env.ISSUE_AUTHOR), about: [`Title: ${line(said.title)}`, `Summary: ${line(said.summary)}`, `Category: ${line(said.category)}`, `License: ${line(held.licence)}`, 'Connects to:', ...hostsOf(held).map((host) => `  ${line(host)}`), ...(tools.length ? ['Tools:', ...tools] : [])].join('\n') };
};

const SENDER = {
  owner: 'The form was sent from the account that owns the package.',
  member: 'The form was sent by a public member of the organization that owns the package.',
  unknown: '**Check who sent this.** Whoever sent the form is not a public member of the organization that owns the package. Ask them to make the membership public, or to confirm from the source repository.',
  other: '**Check who sent this.** The form was sent from another account than the one that owns the package.',
};

const write = async ({ problems, said, publisher, name, listing, sender, about }) => {
  if (problems) return answer(issue, `This can't be listed yet:\n\n- ${String(problems).slice(0, 4000)}${said ? `\n\n${quoted(said, 8000)}` : ''}\n\nEdit the issue when it's fixed, and the check runs again.`);
  // The first half had a stranger's package in its hands, so nothing of what it says is taken on trust.
  const path = fileOf(publisher, name), text = newListing(listing), wrong = problemsOf(path, parseListing(text));
  if (wrong.length || !SENDER[sender]) throw new Error(`The result of the first half is no listing: ${wrong.join(' ')}`);
  const branch = `submission/${issue}`, [version] = Object.keys(listing.versions), title = `feat(integrations): list ${publisher}/${name} ${version}`, last = await pullFrom(branch);
  if (last?.merged_at) return answer(issue, `This is listed already, by #${last.number}.`);
  await putFile({ branch, path, text, message: title });
  const pull = await propose({
    branch, title,
    body: `Closes #${issue}.\n\n${SENDER[sender]}\n\nWhat the package says of itself:\n\n${quoted(about)}\n\nSource: https://github.com/${listing.repository}${listing.folder ? `/tree/HEAD/${listing.folder}` : ''}\n\nBefore you merge, go through [what we look at](https://github.com/${here()}/blob/main/RULES.md#what-we-look-at).`,
  });
  return answer(issue, `The package is fine, and #${pull} lists it. One of us looks at it before it goes on the Hub. You don't have to do anything else.`);
};

if (half === 'read') {
  const result = await read().catch((error) => { if (error instanceof Fixable) return { problems: error.message, said: error.said }; throw error; });
  fs.writeFileSync(file, JSON.stringify(result));
  console.log(result.problems ?? `${result.publisher}/${result.name} can be listed.`);
} else if (half === 'write') await write(JSON.parse(fs.readFileSync(file, 'utf8')));
else if (half === 'failed') await answer(issue, "The check couldn't finish. That's our fault, not your package's, and we can see it. Edit this issue to start the check again.");
else throw new Error('Say read, write or failed.');
