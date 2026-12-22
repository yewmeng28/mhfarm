import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serves a project site from /<repository>/.
  base: '/mhfarm/',
  plugins: [react()],
  // Keep the art as separate files rather than inlining small ones.
  build: { assetsInlineLimit: 0 },
});
