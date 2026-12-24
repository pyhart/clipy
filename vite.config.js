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

export default defineConfig({
  /* All JSX goes through src/editable, so the admin can change texts, links and pictures. */
  plugins: [react({ jsxImportSource: '@clipy/editable' }), ownRuntime],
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
        target: 'http://127.0.0.1:4000',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
