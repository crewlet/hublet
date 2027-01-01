import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// `import 'kit-css:Avatar'` loads the kit's own stylesheet for one component. The kit's chunks import some stylesheets
// from a sibling chunk that tree-shaking drops, so the site names each one it uses.
const KIT = fileURLToPath(new URL('./node_modules/@crewlethq/ui/dist/', import.meta.url));
const kitCss = (): Plugin => ({
  name: 'kit-css',
  enforce: 'pre',
  resolveId(id) {
    if (!id.startsWith('kit-css:')) return null;
    const name = id.slice('kit-css:'.length);
    const file = readdirSync(KIT).find((f) => new RegExp(`^${name}-[A-Z0-9]+\\.css$`).test(f));
    if (!file) throw new Error(`No kit stylesheet for ${name}`);
    return KIT + file;
  },
});

export default defineConfig({
  cacheDir: '.vite',
  plugins: [kitCss(), react()],
  build: { target: 'es2022', cssCodeSplit: false, assetsInlineLimit: 0, chunkSizeWarningLimit: 2_000 },
  // The kit is compiled in, so the pages' HTML comes from the same code as what runs in a browser.
  ssr: { noExternal: [/^@crewlethq\//] },
});
