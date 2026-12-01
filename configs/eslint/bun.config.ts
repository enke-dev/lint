import { defineConfig } from 'eslint/config';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';

import type { FlatConfig, TypescriptOptions } from './typescript.config.js';
import { typescript } from './typescript.config.js';

// Same as `createNode`, but with the bun module resolver.
export function createBun(options?: TypescriptOptions): FlatConfig {
  return defineConfig([eslintPluginPrettierRecommended, typescript('bun', options)]);
}

// Same base as `node`, but with the bun module resolver so builtins such as
// `bun:test` and `bun:sqlite` resolve instead of being flagged as unresolved.
export const bun: FlatConfig = createBun();

// Same as `bun`, plus type-aware rules (needs a tsconfig; see `TypescriptOptions`).
export const bunTypeChecked: FlatConfig = createBun({ typeChecked: true });
