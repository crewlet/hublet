/**
 * The commands from a folder to a published package, as the engine's guide and its command reference give them.
 * One example runs through all of them: the guide's first module, Acme Translate.
 */
export const COMMANDS = {
  /** The image built from Crewlet's main branch has the command, so nobody has to build it. */
  image: 'docker run --rm --pull=always -u "$(id -u):$(id -g)" -v "$PWD:/module" -w /module ghcr.io/crewlet/crewlet:main module pack .',
  pack: 'crewlet module pack .',
  try: `crewlet module try . translate -args '{"text": "Good morning", "to": "de"}'`,
  add: 'crewlet module add ./acme_translate-0.1.0.tar.gz',
  tag: 'git tag v0.1.0 && git push origin v0.1.0',
  address: 'ghcr.io/acme/crewlet-translate:0.1.0',
  sdk: 'go get github.com/crewlet/integrations/sdk/go',
};
