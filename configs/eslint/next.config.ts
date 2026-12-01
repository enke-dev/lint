import eslintPluginNext from '@next/eslint-plugin-next';
import { defineConfig, globalIgnores } from 'eslint/config';

import type { FlatConfig } from './typescript.config.js';

// Next.js rules (`core-web-vitals` includes `recommended`), meant to be combined with `react`.
export const next: FlatConfig = defineConfig([
  // build output and the generated type reference, nested too for monorepos; `out/` only at
  // the root, as a nested one may as well be sources
  globalIgnores(['**/.next/', 'out/', '**/next-env.d.ts']),
  {
    files: ['**/*.js', '**/*.jsx', '**/*.ts', '**/*.tsx'],
    extends: [eslintPluginNext.configs['core-web-vitals']],
  },
]);
