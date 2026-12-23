// Only for `npm run screenshots`: the file is not picked up by the ordinary tests.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  test: { include: ['tools/screenshots/*.shots.ts'] },
});
