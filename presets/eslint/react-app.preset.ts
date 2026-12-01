import { defineConfig } from 'eslint/config';

import { json } from '../../configs/eslint/json.config.js';
import { createNode } from '../../configs/eslint/node.config.js';
import { react, reactTypeChecked } from '../../configs/eslint/react.config.js';
import type { FlatConfig } from '../../configs/eslint/typescript.config.js';

// tsc emits `.js` for `.tsx` sources (`jsx: react-jsx`) and `.jsx` with `jsx: preserve`
const importExtensions = ['js', 'jsx'];

// React app: TypeScript/JavaScript incl. JSX with React, hooks and a11y rules, plus JSON.
export const reactApp: FlatConfig = defineConfig([
  ...createNode({ jsx: true, importExtensions }),
  ...react,
  ...json,
]);

// Same as `reactApp`, plus type-aware rules (needs a tsconfig; see `TypescriptOptions`).
export const reactAppTypeChecked: FlatConfig = defineConfig([
  ...createNode({ jsx: true, importExtensions, typeChecked: true }),
  ...reactTypeChecked,
  ...json,
]);
