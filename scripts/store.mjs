// Writes everything that is listed into a folder, for `crewlet module store` to check, or to sign and publish:
//   node scripts/store.mjs <folder>
// The engine's `make listed-modules` runs it from main as well, so keep its argument and what it writes.
import { files, partsOf, publisherOf, readListing } from './lib/listing.mjs';
import { writeStore } from './lib/store.mjs';

const [, , folder] = process.argv;
if (!folder) throw new Error('Name the folder to write to.');
const all = files();
if (!all.length) throw new Error('Nothing is listed.');
writeStore(folder, all.map((file) => { const listing = readListing(file); return { ...listing, name: partsOf(file).name, publisher: publisherOf(listing) }; }));
console.log(`${all.length} packages are listed.`);
