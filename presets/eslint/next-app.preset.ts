import { defineConfig } from 'eslint/config';

import { json } from '../../configs/eslint/json.config.js';
import { next } from '../../configs/eslint/next.config.js';
import { createNode } from '../../configs/eslint/node.config.js';
import { react, reactTypeChecked } from '../../configs/eslint/react.config.js';
import type { FlatConfig } from '../../configs/eslint/typescript.config.js';

// Next.js app: like `reactApp`, plus Next.js (core web vitals) rules. Relative imports go
// without extensions, as is common in Next.js apps (Turbopack resolves no `.js` to `.ts`).
export const nextApp: FlatConfig = defineConfig([
  ...createNode({ jsx: true, importExtensions: 'never' }),
  ...react,
  ...next,
  ...json,
]);

// Same as `nextApp`, plus type-aware rules (needs a tsconfig; see `TypescriptOptions`).
export const nextAppTypeChecked: FlatConfig = defineConfig([
  ...createNode({ jsx: true, importExtensions: 'never', typeChecked: true }),
  ...reactTypeChecked,
  ...next,
  ...json,
]);
