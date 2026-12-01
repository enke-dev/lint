import { defineConfig } from 'eslint/config';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';

import type { FlatConfig, TypescriptOptions } from './typescript.config.js';
import { typescript } from './typescript.config.js';

// TypeScript / JavaScript for projects that run on node or are bundled, with custom options
// (e.g. `{ jsx: true }` for React apps; see `TypescriptOptions`).
export function createNode(options?: TypescriptOptions): FlatConfig {
  return defineConfig([eslintPluginPrettierRecommended, typescript('node', options)]);
}

// TypeScript / JavaScript for projects that emit via tsc and run on node.
export const node: FlatConfig = createNode();

// Same as `node`, plus type-aware rules (needs a tsconfig; see `TypescriptOptions`).
export const nodeTypeChecked: FlatConfig = createNode({ typeChecked: true });
