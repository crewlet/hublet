// The few calls to GitHub the workflows need, with the workflow's own token.
const API = process.env.GITHUB_API_URL ?? 'https://api.github.com';
const BOT = 'github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>';

export const here = () => process.env.GITHUB_REPOSITORY;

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

/** Puts one file on a branch, as a single commit on top of main. A branch that is there already is replaced. */
export const putFile = async ({ branch, path, text, message }) => {
  const repo = `/repos/${here()}`, main = (await call('GET', `${repo}/git/ref/heads/main`)).object.sha;
  const tree = await call('POST', `${repo}/git/trees`, { base_tree: main, tree: [{ path, mode: '100644', type: 'blob', content: text }] });
  const commit = await call('POST', `${repo}/git/commits`, { message: `${message}\n\nSigned-off-by: ${BOT}`, tree: tree.sha, parents: [main] });
  const ref = `heads/${branch}`, known = await call('GET', `${repo}/git/ref/${ref}`, undefined, { missing: null });
  if (known) await call('PATCH', `${repo}/git/refs/${ref}`, { sha: commit.sha, force: true });
  else await call('POST', `${repo}/git/refs`, { ref: `refs/${ref}`, sha: commit.sha });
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
