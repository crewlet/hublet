// The list as Crewlet's `module catalog` command reads it: a folder with one file for each package, under the package's own name.
import fs from 'node:fs';
import path from 'node:path';
import { stringify } from 'yaml';

/** Writes that folder, which has to be new or empty. `listings` holds {name, publisher, package, versions}, and no name twice. */
export const writeCatalog = (at, listings) => {
  fs.mkdirSync(at, { recursive: true });
  if (fs.readdirSync(at).length) throw new Error(`${at} isn't empty.`);
  for (const { name, publisher, package: source, versions } of listings) {
    const rows = Object.entries(versions).map(([version, { published, digest }]) => [version, { published, digest }]);
    fs.writeFileSync(path.join(at, `${name}.yaml`), stringify({ publisher, source, versions: Object.fromEntries(rows) }, { lineWidth: 0 }), { flag: 'wx' });
  }
};
