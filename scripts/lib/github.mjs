// The few calls to GitHub the workflows need, with the token in GITHUB_TOKEN, and what they say in a run.
import { randomUUID } from 'node:crypto';

const API = process.env.GITHUB_API_URL ?? 'https://api.github.com';
const BOT = 'github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>';

export const here = () => process.env.GITHUB_REPOSITORY;

/** Text from outside, as the message of a command to the runner. Each of these three would end it, and start another. */
export const message = (text) => String(text).replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
export const warn = (text) => console.log(`::warning::${message(text)}`);
/** Output of a program that had text from outside in its hands. The runner follows no command in it. */
export const show = (output) => { const end = randomUUID(); console.log(`::stop-commands::${end}\n${output}\n::${end}::`); };

/** One call. `missing` is what a 404 gives back instead of an error. */
export const call = async (method, path, body, { missing } = {}) => {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(API + path, {
    method, signal: AbortSignal.timeout(30_000),
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'hublet', ...(token && { authorization: `Bearer ${token}` }) },
    ...(body && { body: JSON.stringify(body) }),
  });
  if (response.status === 404 && missing !== undefined) return missing;
  if (!response.ok) throw new Error(`GitHub answered ${response.status} to ${method} ${path}: ${(await response.text()).slice(0, 300)}`);
  return response.status === 204 ? true : response.json();
};

/** A commit with these files on top of another one. No branch has it yet. */
const commit = async ({ parent, files, message, by }) => {
  const repo = `/repos/${here()}`, tree = await call('POST', `${repo}/git/trees`, { base_tree: parent, tree: files.map(({ path, text }) => ({ path, mode: '100644', type: 'blob', content: text })) });
  return (await call('POST', `${repo}/git/commits`, { message: `${message}\n\nSigned-off-by: ${by}`, tree: tree.sha, parents: [parent] })).sha;
};
const main = async () => (await call('GET', `/repos/${here()}/git/ref/heads/main`)).object.sha;

/** Puts one file on a branch, as a single commit on top of main. A branch that is there already is replaced. */
export const putFile = async ({ branch, path, text, message }) => {
  const repo = `/repos/${here()}`, sha = await commit({ parent: await main(), files: [{ path, text }], message, by: BOT });
  const ref = `heads/${branch}`, known = await call('GET', `${repo}/git/ref/${ref}`, undefined, { missing: null });
  if (known) await call('PATCH', `${repo}/git/refs/${ref}`, { sha, force: true });
  else await call('POST', `${repo}/git/refs`, { ref: `refs/${ref}`, sha });
};

/**
 * Changes files on main in one commit, without a pull request. Only the app named by APP_SLUG may do that. Each file's
 * `change` gets the text that main has and gives back the new one, or nothing to leave it. If main moves meanwhile, it
 * starts again from there. Gives back the commit, or nothing if there was nothing to change.
 */
export const addToMain = async ({ files, title }) => {
  const repo = `/repos/${here()}`, login = `${process.env.APP_SLUG}[bot]`, { id } = await call('GET', `/users/${encodeURIComponent(login)}`);
  for (let left = 5; ; left--) {
    const parent = await main(), changed = [];
    for (const { path, change } of files) {
      const held = await call('GET', `${repo}/contents/${path}?ref=${parent}`, undefined, { missing: null });
      const text = held && await change(Buffer.from(held.content, 'base64').toString('utf8'));
      if (text) changed.push({ path, text });
    }
    if (!changed.length) return undefined;
    const sha = await commit({ parent, files: changed, message: title, by: `${login} <${id}+${login}@users.noreply.github.com>` });
    try { await call('PATCH', `${repo}/git/refs/heads/main`, { sha, force: false }); return sha; } catch (error) { if (left <= 1 || await main() === parent) throw error; }
  }
};

/** The newest pull request from a branch, open or closed. */
export const pullFrom = async (branch) => (await call('GET', `/repos/${here()}/pulls?state=all&per_page=1&head=${here().split('/')[0]}:${encodeURIComponent(branch)}`))[0];

/**
 * Opens the branch's pull request, or brings it up to date. GitHub holds the checks of one that a workflow opened until
 * somebody who may write here starts them, so `body` begins with how.
 */
export const propose = async ({ branch, title, body }) => {
  const repo = `/repos/${here()}`, last = await pullFrom(branch), text = `To start the checks, choose **Approve workflows to run** below.\n\n${body}`;
  const pull = last?.state === 'open'
    ? await call('PATCH', `${repo}/pulls/${last.number}`, { title, body: text })
    : await call('POST', `${repo}/pulls`, { title, body: text, head: branch, base: 'main' });
  return pull.number;
};

/** Writes this workflow's one comment on an issue, or changes it. */
export const answer = async (issue, text) => {
  const MARK = '<!-- hublet -->', repo = `/repos/${here()}`, body = `${MARK}\n${text}`;
  const own = (await call('GET', `${repo}/issues/${issue}/comments?per_page=100`)).find((comment) => comment.user?.login === 'github-actions[bot]' && comment.body?.startsWith(MARK));
  if (own) await call('PATCH', `${repo}/issues/comments/${own.id}`, { body });
  else await call('POST', `${repo}/issues/${issue}/comments`, { body });
};

/** Text from outside, as a block that can't format, link or mention anything. */
export const quoted = (text, most = 20_000) => {
  const clean = String(text).replace(/[^\P{C}\n\t]/gu, '').slice(0, most), ticks = Math.max(2, ...[...clean.matchAll(/`+/g)].map((run) => run[0].length));
  return `${'`'.repeat(ticks + 1)}text\n${clean}\n${'`'.repeat(ticks + 1)}`;
};
