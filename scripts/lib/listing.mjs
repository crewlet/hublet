// The files under integrations/, one for each package: where they are, what may be in them, and how a version is added.
import fs from 'node:fs';
import path from 'node:path';
import { parseDocument } from 'yaml';
import { byVersion, DIGEST, isPackage, ownerOf, VERSION } from './registry.mjs';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const FOLDER = 'integrations';

export const NAME = /^(?=.{1,40}$)[a-z][a-z0-9]*(_[a-z0-9]+)*$/;
export const ACCOUNT = /^(?=.{1,39}$)[a-z0-9]+(-[a-z0-9]+)*$/;
const REPOSITORY = /^(?=.{1,140}$)[A-Za-z0-9]+(-[A-Za-z0-9]+)*\/(?!\.{1,2}$)[A-Za-z0-9._-]+$/;
const IN_REPOSITORY = /^(?=.{1,200}$)(?!\.)[A-Za-z0-9._-]+(\/(?!\.)[A-Za-z0-9._-]+)*$/;
/** Addresses of the website's own. An account of that name would take them over. */
const TAKEN = new Set(['assets', 'browse', 'logos', 'publish']);

const isDay = (day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().startsWith(day);
const isNumber = (value) => Number.isSafeInteger(value) && value > 0;
const isLine = (text) => typeof text === 'string' && text.trim() !== '' && text.length <= 300 && !/[\r\n]/.test(text);

export const isRepository = (value) => typeof value === 'string' && REPOSITORY.test(value);
export const isFolder = (value) => typeof value === 'string' && IN_REPOSITORY.test(value);
export const fileOf = (publisher, name) => `${FOLDER}/${publisher}/${name}.yaml`;
/** The account and the package's name that a listing's path holds. */
export const partsOf = (file) => { const [, publisher, last] = file.split('/'); return { publisher, name: last.replace(/\.yaml$/, '') }; };
/** Who makes it, as people read it: the account as it is written on GitHub. */
export const publisherOf = ({ repository }) => { const [owner] = repository.split('/'); return owner === 'crewlet' ? 'Crewlet' : owner; };

/** The other listing that has the same name, if there is one. Crewlet tells packages apart by their own name alone, so each name is listed once. */
export const takenBy = (file, all = files()) => all.find((other) => other !== file && partsOf(other).name === partsOf(file).name);

/** What is wrong with a listing, a sentence for each thing. `file` is its path in this repository. */
export const problemsOf = (file, listing) => {
  const wrong = [], [, publisher, last, ...more] = file.split('/'), name = last?.replace(/\.yaml$/, '');
  const say = (ok, text) => { if (!ok) wrong.push(text); };
  const only = (value, keys, where) => { for (const key of Object.keys(value)) say(keys.includes(key), `${where}: nothing reads "${key}".`); };
  if (more.length || !last?.endsWith('.yaml') || !ACCOUNT.test(publisher ?? '') || !NAME.test(name)) return [`${file} has to be ${FOLDER}/<GitHub account>/<name>.yaml, in small letters.`];
  if (!listing || typeof listing !== 'object' || Array.isArray(listing)) return [`${file} is empty.`];
  only(listing, ['package', 'repository', 'folder', 'ids', 'versions', 'blocked'], file);
  say(!TAKEN.has(publisher), `The website uses the address /${publisher} itself, so an account of that name can't be listed.`);
  say(isPackage(listing.package), `package has to be an address on ghcr.io without a version, such as ghcr.io/acme/crewlet-translate.`);
  say(isRepository(listing.repository), `repository has to be <account>/<repository> on GitHub.`);
  say(listing.folder === undefined || isFolder(listing.folder), `folder has to be a path inside the repository.`);
  say(isNumber(listing.ids?.owner) && isNumber(listing.ids?.repository), `ids needs GitHub's numbers for the owner and the repository.`);
  if (isPackage(listing.package)) say(ownerOf(listing.package) === publisher, `The package belongs to ${ownerOf(listing.package)}, so its file has to be in ${FOLDER}/${ownerOf(listing.package)}/.`);
  if (isRepository(listing.repository)) say(listing.repository.split('/')[0].toLowerCase() === publisher, `The repository has to belong to ${publisher}, like the package.`);
  const versions = Object.entries(listing.versions ?? {});
  say(versions.length > 0, `versions needs at least one version.`);
  for (const [version, it] of versions) {
    say(VERSION.test(version), `${version}: a version is three numbers, such as 1.2.0.`);
    if (!it || typeof it !== 'object') { wrong.push(`${version} needs published and digest.`); continue; }
    only(it, ['published', 'digest', 'changes'], version);
    say(isDay(it.published), `${version}: published has to be a day, such as 2026-12-30.`);
    say(DIGEST.test(it.digest), `${version}: digest has to be the sha256 that was printed when it was published.`);
    say(it.changes === undefined || (Array.isArray(it.changes) && it.changes.length > 0 && it.changes.every(isLine)), `${version}: changes has to be a list of short lines.`);
  }
  const blocked = listing.blocked ?? {};
  say(typeof blocked === 'object' && !Array.isArray(blocked), `blocked has to name versions, each with the reason.`);
  for (const [version, why] of Object.entries(blocked)) {
    say(VERSION.test(version) && isLine(why), `blocked: ${version} has to be a version with the reason as one short line.`);
    say(!Object.hasOwn(listing.versions ?? {}, version), `${version} is listed and blocked. Take it out of versions.`);
  }
  return wrong;
};

/** Reads one listing from its text. Broken YAML throws. */
export const parseListing = (text) => {
  const document = parseDocument(text);
  if (document.errors.length) throw new Error(document.errors[0].message);
  return document.toJS({ maxAliasCount: 0 });
};

export const versionsOf = (listing) => Object.keys(listing.versions).sort(byVersion);

/** Every listing's path, in order. */
export const files = (root = ROOT) => fs.readdirSync(path.join(root, FOLDER), { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name !== '.DS_Store').map((entry) => path.relative(root, path.join(entry.parentPath, entry.name))).sort();

export const readListing = (file, root = ROOT) => parseListing(fs.readFileSync(path.join(root, file), 'utf8'));

const OPTIONS = { lineWidth: 0, flowCollectionPadding: true };
const entry = (document, { published, digest }) => document.createNode({ published, digest });

/** A new listing's text. */
export const newListing = ({ package: address, repository, folder, ids, versions }) => {
  const document = parseDocument('{}');
  document.contents = document.createNode({ package: address, repository, ...(folder && { folder }), ids, versions: {} });
  document.get('ids').flow = true;
  for (const [version, it] of Object.entries(versions)) document.setIn(['versions', version], entry(document, it));
  return document.toString(OPTIONS);
};

/** The same text with more versions at its end. What a person wrote in it stays. */
export const withVersions = (text, versions) => {
  const document = parseDocument(text);
  for (const [version, it] of Object.entries(versions)) if (!document.hasIn(['versions', version])) document.setIn(['versions', version], entry(document, it));
  return document.toString(OPTIONS);
};
