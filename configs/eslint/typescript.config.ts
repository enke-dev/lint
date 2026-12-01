import { fixupPluginRules } from '@eslint/compat';
import eslintPluginJs from '@eslint/js';
import type { Linter } from 'eslint';
import type { Config } from 'eslint/config';
import { defineConfig } from 'eslint/config';
import eslintPluginImport from 'eslint-plugin-import';
import eslintPluginImportExtension from 'eslint-plugin-import-extensions';
import eslintPluginSimpleImportSort from 'eslint-plugin-simple-import-sort';
import eslintPluginUnusedImports from 'eslint-plugin-unused-imports';
import eslintTs from 'typescript-eslint';

export type FlatConfig = ReturnType<typeof defineConfig>;

// `eslint/config` only re-exports the flattened `Config`; the extends-capable variant
// accepted inside `defineConfig()` is derived from its parameter type (dropping the
// nested-array branch of the InfiniteArray it expects).
export type ConfigWithExtends = Exclude<
  Parameters<typeof defineConfig>[number],
  readonly unknown[]
>;

// shared parser options
export const parserOptions: Linter.ParserOptions = {
  ecmaVersion: 'latest',
  sourceType: 'module',
};

export function setTsConfigRootDir(dir: string): Config {
  return { languageOptions: { parserOptions: { project: true, tsconfigRootDir: dir } } };
}

// shared import-sort groups
export const importSortGroups = [
  // Side effect imports.
  ['^\\u0000'],
  // Node.js builtins prefixed with `node:`.
  ['^node:'],
  // Packages.
  // Things that start with a letter (or digit or underscore), or `@` followed by a letter.
  ['^@?\\w'],
  // Absolute imports and other imports such as Vue-style `@/foo`.
  // Anything not matched in another group.
  ['^'],
  // Relative imports.
  // Anything that starts with a dot.
  ['^\\.'],
  // Assetic imports, most likely inline loaded style files for lit components
  // or raw loaded files like images, meta data or fonts.
  ['\\?(inline|raw)$'],
];

export interface TypescriptOptions {
  // Enable type-aware linting (`strictTypeChecked` + `stylisticTypeChecked`). Requires a
  // TypeScript program: `projectService` auto-discovers the nearest tsconfig, but files not
  // covered by one will error unless `parserOptions.projectService.allowDefaultProject` is
  // configured. Slower than the syntactic-only default.
  typeChecked?: boolean;
  // Lint `.jsx` / `.tsx` files as well, e.g. for React apps.
  jsx?: boolean;
  // Extensions relative imports must end with, the first one used by the autofix. An empty
  // list forbids extensions instead, e.g. for Next.js apps importing `./Button`.
  importExtensions?: readonly string[];
}

// relative specifiers (`\x2F` is `/`, esquery-safe), with any or a script extension
const relativePattern = '^\\.{1,2}\\x2F';
const anyExtensionPattern = '\\.\\w+$';
const scriptExtensionPattern = `${relativePattern}.*\\.(c|m)?(j|t)sx?$`;
const scriptExtensionMessage = 'Relative imports must not end with a script extension.';

// JavaScript / TypeScript base config, parametrised by runtime target.
//
// Relative imports carry the emitted `.js` extension by default: tsc emits `.js`, and
// runtimes that execute TypeScript directly (bun, ts-node, --experimental-strip-types)
// resolve a `.js` specifier back to the neighbouring `.ts` source anyway. `runtime`
// therefore only switches the resolver, so bun builtins (`bun:test`, `bun:sqlite`) are
// recognised rather than flagged as unresolved.
export function typescript(
  runtime: 'node' | 'bun',
  { typeChecked = false, jsx = false, importExtensions = ['js'] }: TypescriptOptions = {}
): ConfigWithExtends {
  return {
    files: jsx ? ['**/*.js', '**/*.jsx', '**/*.ts', '**/*.tsx'] : ['**/*.js', '**/*.ts'],
    extends: [
      eslintPluginJs.configs.recommended,
      ...(typeChecked ? eslintTs.configs.strictTypeChecked : eslintTs.configs.strict),
      ...(typeChecked ? eslintTs.configs.stylisticTypeChecked : eslintTs.configs.stylistic),
      eslintPluginImport.flatConfigs.recommended,
    ],
    plugins: {
      'simple-import-sort': eslintPluginSimpleImportSort,
      'unused-imports': eslintPluginUnusedImports,
      'import-extensions': fixupPluginRules(eslintPluginImportExtension),
    },
    // type-aware rules need a program; projectService (tseslint v8) auto-discovers tsconfig
    languageOptions: {
      parserOptions: typeChecked ? { ...parserOptions, projectService: true } : parserOptions,
    },
    settings: {
      'import/resolver': {
        typescript: runtime === 'bun' ? { bun: true, node: true } : { node: true },
      },
    },
    rules: {
      // formatting
      '@typescript-eslint/no-unused-expressions': [
        'error',
        { allowShortCircuit: true, allowTernary: true },
      ],
      curly: 'error',
      'linebreak-style': ['error', 'unix'],
      quotes: ['error', 'single', { avoidEscape: true }],
      semi: ['error', 'always'],
      'no-console': 'error',

      // import sorting
      'simple-import-sort/imports': ['error', { groups: importSortGroups }],
      'simple-import-sort/exports': 'error',
      // import extensions
      ...(importExtensions.length > 0
        ? {
            'import-extensions/require-extensions': [
              'error',
              { expectedExtensions: importExtensions },
            ],
            'import-extensions/require-index': ['error', { expectedExtensions: importExtensions }],
            // `import-extensions` skips dynamic imports
            'no-restricted-syntax': [
              'error',
              {
                selector: `ImportExpression > Literal.source[value=/${relativePattern}/]:not([value=/${anyExtensionPattern}/])`,
                message: `Relative imports must end with ${importExtensions.map(extension => `.${extension}`).join(' or ')}.`,
              },
            ],
          }
        : {
            'import-extensions/require-extensions': 'off',
            'import-extensions/require-index': 'off',
          }),

      // import rules
      'import/enforce-node-protocol-usage': ['error', 'always'], // enforce node: import prefix
      'import/consistent-type-specifier-style': ['error', 'prefer-top-level'], // type imports
      'import/first': 'error',
      'import/newline-after-import': 'error',
      'import/no-duplicates': 'error',
      'import/no-unresolved': 'error',
      'import/extensions': [
        'error',
        'ignorePackages',
        importExtensions.length > 0
          ? {
              ts: 'never',
              ...(jsx && { tsx: 'never' }),
              ...Object.fromEntries(importExtensions.map(extension => [extension, 'always'])),
            }
          : { js: 'never', ts: 'never', ...(jsx && { jsx: 'never', tsx: 'never' }) },
      ],
      // `import/extensions` misses e.g. `./Button.js` resolving to `Button.tsx`, and dynamic
      // imports entirely
      ...(importExtensions.length === 0 && {
        'no-restricted-imports': [
          'error',
          { patterns: [{ regex: scriptExtensionPattern, message: scriptExtensionMessage }] },
        ],
        'no-restricted-syntax': [
          'error',
          {
            selector: `ImportExpression > Literal.source[value=/${scriptExtensionPattern}/]`,
            message: scriptExtensionMessage,
          },
        ],
      }),
      'prettier/prettier': ['error', {}, { usePrettierrc: true }],

      // unused imports
      '@typescript-eslint/no-unused-vars': 'off',
      'unused-imports/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
      'unused-imports/no-unused-imports': 'error',
    },
  };
}
