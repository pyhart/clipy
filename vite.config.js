import { defineConfig } from 'vite';
import path from 'node:path';
import react from '@vitejs/plugin-react';

/* The React plugin asks Vite to bundle the JSX runtime on its own. Ours shares its settings with the app, so it must stay a normal source file. */
const ownRuntime = {
  name: 'clipy-own-runtime',
  configResolved(config) {
    const deps = config.optimizeDeps;
    deps.include = deps.include?.filter((id) => !id.startsWith('@clipy/'));
  }
};

/* Writes dist/pages.json: the address and name of every public page. The server uses it for the sitemap and for titles in search results. */
const pageList = {
  name: 'clipy-page-list',
  apply: 'build',
  async generateBundle() {
    const { build } = await import('esbuild');
    const out = await build({ entryPoints: ['src/data/pages.js'], bundle: true, write: false, format: 'esm', platform: 'node', banner: { js: 'globalThis.window ??= { location: { search: "" } }; window.self = window.top = window;' } });
    const { SITE_PAGES } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString('base64')}`);
    this.emitFile({ type: 'asset', fileName: 'pages.json', source: JSON.stringify(Object.fromEntries(SITE_PAGES.flatMap(([, list]) => list))) });
  }
};

export default defineConfig({
  /* All JSX goes through src/editable, so the admin can change texts, links and pictures. */
  plugins: [react({ jsxImportSource: '@clipy/editable' }), ownRuntime, pageList],
  resolve: { alias: { '@clipy/editable': path.resolve(import.meta.dirname, 'src/editable') } },
  /* Only our own page. Without this Vite also searches every page in _refs, and the first load after an update stays blank for a while. */
  optimizeDeps: { entries: ['index.html'], include: ['react/jsx-runtime', 'react/jsx-dev-runtime'] },
  server: {
    port: 5173,
    strictPort: true,
    host: true,
    watch: { ignored: ['**/_refs/**', '**/data/**', '**/dist/**'] },
    proxy: {
      '/api': {
        target: `http://127.0.0.1:${process.env.PORT || 4000}`,
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
