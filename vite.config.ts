/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serves a project site from /<repository>/.
  base: '/mhfarm/',
  plugins: [react()],
  // Keep the art as separate files rather than inlining small ones.
  build: { assetsInlineLimit: 0 },
  // Only the game's own tests: the repository may hold other folders with copies of them.
  test: { include: ['src/**/*.test.{ts,tsx}'] },
});
