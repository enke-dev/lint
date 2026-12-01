import eslintPluginReact from '@eslint-react/eslint-plugin';
import type { Linter } from 'eslint';
import { defineConfig } from 'eslint/config';
import eslintPluginJsxA11y from 'eslint-plugin-jsx-a11y-x';
import eslintPluginReactHooks from 'eslint-plugin-react-hooks';

import type { ConfigWithExtends, FlatConfig } from './typescript.config.js';
import { parserOptions } from './typescript.config.js';

// eslint-plugin-react-hooks (maintained by the React team, incl. the compiler rules) stays the
// authority on hooks, so the duplicates in @eslint-react are turned off instead of the originals.
const hooksDuplicates: Linter.RulesRecord = Object.fromEntries(
  Object.keys(
    eslintPluginReact.configs['disable-conflict-eslint-plugin-react-hooks'].rules ?? {}
  ).map(rule => [rule.replace(/^react-hooks\//, '@eslint-react/'), 'off'])
);

// Tests call functions named like hooks, e.g. the `use` callback of a Playwright fixture,
// which `rules-of-hooks` takes for React's `use`. All other rules still apply there.
const testFiles = [
  '**/*.test.{js,jsx,ts,tsx}',
  '**/*.spec.{js,jsx,ts,tsx}',
  '**/__tests__/**',
  '**/fixtures/**',
  '**/fixtures.{js,ts}',
  '**/*.fixtures.{js,ts}',
];

// React support: component, DOM, hooks and a11y rules. Hooks live in plain `.ts` files too,
// hence all script extensions.
function reactConfig(typeChecked: boolean): ConfigWithExtends {
  return {
    files: ['**/*.js', '**/*.jsx', '**/*.ts', '**/*.tsx'],
    extends: [
      eslintPluginReact.configs[
        typeChecked ? 'recommended-type-checked' : 'recommended-typescript'
      ],
      eslintPluginReactHooks.configs.flat.recommended,
      eslintPluginJsxA11y.configs.recommended,
    ],
    languageOptions: { parserOptions: { ...parserOptions, ecmaFeatures: { jsx: true } } },
    rules: hooksDuplicates,
  };
}

const testConfig: ConfigWithExtends = {
  files: testFiles,
  rules: { 'react-hooks/rules-of-hooks': 'off' },
};

export const react: FlatConfig = defineConfig([reactConfig(false), testConfig]);

// Same as `react`, plus rules that need type information (pair with a type-checked base).
export const reactTypeChecked: FlatConfig = defineConfig([reactConfig(true), testConfig]);
