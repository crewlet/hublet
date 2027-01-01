import type { Module } from './hub';

/** Every address that leaves the site, in one place. */
const GITHUB = 'https://github.com', HUB = `${GITHUB}/crewlet/hublet`, OWN = `${GITHUB}/crewlet/integrations`;
/** Crewlet's documentation. `latest` leads to the newest version of a page. */
const DOCS = 'https://docs.crewlet.com/engine/latest';
export const LINKS = {
  crewlet: 'https://crewlet.com',
  docs: `${DOCS}/#integrations`,
  overview: `${DOCS}/concepts/overview/`,
  engine: `${GITHUB}/crewlet/crewlet`,
  github: HUB,
  form: `${HUB}/issues/new?template=integration.yml`,
  rules: `${HUB}/blob/main/RULES.md`,
  action: `${HUB}/tree/main/.github/actions/publish`,
  security: `${HUB}/blob/main/SECURITY.md`,
  licence: `${HUB}/blob/main/LICENSE`,
  // These three pages are not on the documentation site yet.
  guide: `${GITHUB}/crewlet/crewlet/blob/main/docs/guides/writing-an-integration.md`,
  commands: `${GITHUB}/crewlet/crewlet/blob/main/docs/reference/cli.md#crewlet-module`,
  format: `${GITHUB}/crewlet/crewlet/blob/main/docs/reference/module-format.md`,
  sdk: `${OWN}/tree/main/sdk`,
  sdkLicence: `${OWN}/blob/main/sdk/LICENSE`,
  protocol: `${OWN}/blob/main/sdk/protocol.md`,
  sdkGo: `${OWN}/tree/main/sdk/go/module`,
  sdkGoTest: `${OWN}/tree/main/sdk/go/moduletest`,
  sdkTypescript: `${OWN}/tree/main/sdk/examples/typescript`,
  sdkPython: `${OWN}/tree/main/sdk/examples/python`,
};
const at = (m: Module, kind: 'tree' | 'blob', file: string): string => `${GITHUB}/${m.repository}/${kind}/HEAD/${[m.folder, file].filter(Boolean).join('/')}`.replace(/\/$/, '');
/** The package's source at GitHub, its README, and where its author takes problems. */
export const sourceOf = (m: Module): string => at(m, 'tree', '');
export const readmeAt = (m: Module): string => at(m, 'blob', 'README.md');
export const issuesOf = (m: Module): string => `${GITHUB}/${m.repository}/issues`;
