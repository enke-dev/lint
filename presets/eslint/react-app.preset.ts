import { defineConfig } from 'eslint/config';

import { json } from '../../configs/eslint/json.config.js';
import { createNode } from '../../configs/eslint/node.config.js';
import { react, reactTypeChecked } from '../../configs/eslint/react.config.js';
import type { FlatConfig } from '../../configs/eslint/typescript.config.js';

// React app: TypeScript/JavaScript incl. JSX with React, hooks and a11y rules, plus JSON.
// Relative imports end with `.js`, or `.jsx` for `.tsx` sources with `jsx: preserve`.
export const reactApp: FlatConfig = defineConfig([...createNode({ jsx: true }), ...react, ...json]);

// Same as `reactApp`, plus type-aware rules (needs a tsconfig; see `TypescriptOptions`).
export const reactAppTypeChecked: FlatConfig = defineConfig([
  ...createNode({ jsx: true, typeChecked: true }),
  ...reactTypeChecked,
  ...json,
]);
