// Reads public packages from ghcr.io, as an engine does: signed in as nobody, and only bytes that match their digest.
import { createHash } from 'node:crypto';

const HOST = 'ghcr.io';
const MANIFEST = 'application/vnd.oci.image.manifest.v1+json';
/** The engine's own limit for a package. */
const MAX_PACKAGE = 32 * 1024 * 1024;
const MAX_ANSWER = 4 * 1024 * 1024;

export const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export const DIGEST = /^sha256:[a-f0-9]{64}$/;
const PACKAGE = /^ghcr\.io(\/[a-z0-9]+(?:(?:\.|_|__|-+)[a-z0-9]+)*){2,}$/;

export const isPackage = (address) => typeof address === 'string' && address.length <= 255 && PACKAGE.test(address);
/** Where the package of a repository is: under the repository's name, and the folder's if the integration is in one. scripts/publish.sh puts it there. */
export const packageOf = (repository, folder) => `${HOST}/${[repository, ...(folder ? [folder.split('/').at(-1)] : [])].join('/')}`.toLowerCase();
/** The account in a package's address. */
export const ownerOf = (address) => address.split('/')[1];

/** The older of two versions first. */
export const byVersion = (a, b) => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

/** The registry answers the same for a package that doesn't exist and for a private one. */
export class NotPublic extends Error {}

const read = async (response, most) => {
  const parts = [];
  let size = 0;
  for await (const part of response.body) {
    size += part.length;
    if (size > most) throw new Error(`The registry sent more than ${most} bytes.`);
    parts.push(part);
  }
  return Buffer.concat(parts);
};

const ask = async (url, headers) => {
  for (let wait = 1000; ; wait *= 4) {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(120_000) }).catch((error) => error);
    const busy = response instanceof Error || response.status === 429 || response.status >= 500;
    if (!busy) return response;
    if (wait > 20_000) throw new Error(`${HOST} doesn't answer: ${response instanceof Error ? response.message : response.status}`);
    await new Promise((done) => setTimeout(done, wait));
  }
};

/** One package, with the token the registry gives to anybody. */
export const open = async (address) => {
  if (!isPackage(address)) throw new Error(`${address} isn't a package on ${HOST}.`);
  const name = address.slice(HOST.length + 1);
  const signIn = await ask(`https://${HOST}/token?service=${HOST}&scope=repository:${name}:pull`);
  if (!signIn.ok) throw new NotPublic(`There is no public package at ${address}.`);
  const { token } = JSON.parse(await read(signIn, MAX_ANSWER));
  const get = async (path, accept) => {
    const response = await ask(`https://${HOST}/v2/${name}/${path}`, { authorization: `Bearer ${token}`, ...(accept && { accept }) });
    if ([401, 403, 404].includes(response.status)) throw new NotPublic(`There is no public package at ${address} (${path}).`);
    if (!response.ok) throw new Error(`${HOST} answered ${response.status} for ${name}/${path}.`);
    return response;
  };
  return {
    /** Every finished version, the oldest first. */
    async versions() {
      const found = [];
      for (let path = 'tags/list?n=1000'; path;) {
        const response = await get(path), next = /<[^>]*\/(tags\/list\?[^>]+)>;\s*rel="next"/.exec(response.headers.get('link') ?? '');
        found.push(...(JSON.parse(await read(response, MAX_ANSWER)).tags ?? []));
        path = next?.[1];
      }
      return found.filter((tag) => VERSION.test(tag)).sort(byVersion);
    },
    /** The digest an engine pins: the one of the package file itself, which is the image's only layer. */
    async digest(version) {
      const { layers } = JSON.parse(await read(await get(`manifests/${version}`, MANIFEST), MAX_ANSWER));
      const digest = layers?.[0]?.digest;
      if (layers?.length !== 1 || !DIGEST.test(digest)) throw new Error(`${address}:${version} isn't a Crewlet package.`);
      return digest;
    },
    async file(digest) {
      const bytes = await read(await get(`blobs/${digest}`), MAX_PACKAGE);
      if (`sha256:${createHash('sha256').update(bytes).digest('hex')}` !== digest) throw new Error(`${HOST} sent other bytes than ${digest}.`);
      return bytes;
    },
  };
};
