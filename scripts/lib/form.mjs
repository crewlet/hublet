// Reads the form "List an integration" out of the issue GitHub makes of it.
import { isFolder, isRepository } from './listing.mjs';

const EMPTY = '_No response_';

/** The answers, by the labels the form gives them. */
export const answersOf = (body) => {
  const answers = {};
  for (const part of String(body ?? '').slice(0, 20_000).replace(/\r/g, '').split(/^### /m).slice(1)) {
    const end = part.indexOf('\n'), value = end < 0 ? '' : part.slice(end).trim();
    answers[part.slice(0, end < 0 ? undefined : end).trim()] ??= value === EMPTY ? '' : value;
  }
  return answers;
};

const bare = (text) => text.replace(/^`+|`+$/g, '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');

/** What the form asks for, tidied up: {repository, folder}, or {problems} with a sentence for each answer that can't be read. */
export const readForm = (body) => {
  const answers = answersOf(body), problems = [];
  const repository = bare(answers.Repository ?? '').replace(/^github\.com\//i, '').replace(/\.git$/, '');
  const folder = bare(answers['Folder in the repository'] ?? '').replace(/^(\.\/|\/)+/, '');
  if (!isRepository(repository)) problems.push('**Repository** has to be a repository on GitHub, such as `acme/crewlet-translate`.');
  if (folder && !isFolder(folder)) problems.push('**Folder in the repository** has to be a path such as `integrations/translate`. Leave it empty if the integration is at the top.');
  if (!/^- \[x\]/im.test(answers.Rules ?? '')) problems.push('Please agree to the **Rules**.');
  return problems.length ? { problems } : { repository, ...(folder && { folder }) };
};
