import eslintPluginJs from '@eslint/js';
import type { Linter } from 'eslint';
import type { Config } from 'eslint/config';
import { defineConfig } from 'eslint/config';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import { importX } from 'eslint-plugin-import-x';
import eslintPluginN from 'eslint-plugin-n';
import eslintPluginSimpleImportSort from 'eslint-plugin-simple-import-sort';
import eslintPluginUnusedImports from 'eslint-plugin-unused-imports';
import eslintTs from 'typescript-eslint';

export type FlatConfig = ReturnType<typeof defineConfig>;

// eslint-plugin-import-x is registered as `import`, so rule ids, disable comments and overrides
// stay as they were with eslint-plugin-import
const importRecommended: Linter.RulesRecord = Object.fromEntries(
  Object.entries(importX.flatConfigs.recommended.rules ?? {}).map(([rule, entry]) => [
    rule.replace(/^import-x\//, 'import/'),
    entry,
  ])
);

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
  // Whether relative imports end with the emitted extension (`./Button.js`, or `./Button.jsx`
  // for `.tsx` sources), or must not have any, e.g. for Next.js apps importing `./Button`.
  importExtensions?: 'always' | 'never';
}

// JavaScript / TypeScript base config, parametrised by runtime target.
//
// Relative imports carry the emitted `.js` extension by default: tsc emits `.js`, and
// runtimes that execute TypeScript directly (bun, ts-node, --experimental-strip-types)
// resolve a `.js` specifier back to the neighbouring `.ts` source anyway. `runtime`
// therefore only switches the resolver, so bun builtins (`bun:test`, `bun:sqlite`) are
// recognised rather than flagged as unresolved.
export function typescript(
  runtime: 'node' | 'bun',
  { typeChecked = false, jsx = false, importExtensions = 'always' }: TypescriptOptions = {}
): ConfigWithExtends {
  return {
    files: jsx ? ['**/*.js', '**/*.jsx', '**/*.ts', '**/*.tsx'] : ['**/*.js', '**/*.ts'],
    extends: [
      eslintPluginJs.configs.recommended,
      ...(typeChecked ? eslintTs.configs.strictTypeChecked : eslintTs.configs.strict),
      ...(typeChecked ? eslintTs.configs.stylisticTypeChecked : eslintTs.configs.stylistic),
    ],
    plugins: {
      import: importX,
      'simple-import-sort': eslintPluginSimpleImportSort,
      'unused-imports': eslintPluginUnusedImports,
      n: eslintPluginN,
    },
    // type-aware rules need a program; projectService (tseslint v8) auto-discovers tsconfig
    languageOptions: {
      parserOptions: typeChecked ? { ...parserOptions, projectService: true } : parserOptions,
    },
    settings: {
      'import-x/resolver-next': [createTypeScriptImportResolver({ bun: runtime === 'bun' })],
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

      // type-aware rules, relaxed where `strictTypeChecked` flags common idioms
      ...(typeChecked && {
        // `onClick={() => setOpen(false)}`
        '@typescript-eslint/no-confusing-void-expression': [
          'error',
          { ignoreArrowShorthand: true },
        ],
        // numbers and booleans render as expected, nullish values do not
        '@typescript-eslint/restrict-template-expressions': [
          'error',
          {
            allowAny: false,
            allowBoolean: true,
            allowNever: false,
            allowNullish: false,
            allowNumber: true,
            allowRegExp: false,
          },
        ],
      }),

      // import sorting
      'simple-import-sort/imports': ['error', { groups: importSortGroups }],
      'simple-import-sort/exports': 'error',
      // import extensions, static and dynamic ones, resolved from the source to the emitted file
      ...(importExtensions === 'always' && {
        'n/file-extension-in-import': ['error', 'always'],
      }),

      // import rules
      ...importRecommended,
      'n/prefer-node-protocol': 'error', // enforce node: import prefix
      'import/consistent-type-specifier-style': ['error', 'prefer-top-level'], // type imports
      'import/first': 'error',
      'import/newline-after-import': 'error',
      'import/no-duplicates': 'error',
      'import/no-unresolved': 'error',
      'import/extensions': [
        'error',
        'ignorePackages',
        importExtensions === 'always'
          ? { js: 'always', ts: 'never', ...(jsx && { jsx: 'always', tsx: 'never' }) }
          : {
              pattern: { js: 'never', ts: 'never', ...(jsx && { jsx: 'never', tsx: 'never' }) },
              // `ignorePackages` spares packages a missing extension only; files of packages stay
              // as written, as exports maps resolve them literally (`@/` and `~/` are aliases)
              pathGroupOverrides: [
                { pattern: '@?*/**', action: 'ignore' },
                { pattern: '[!.@~]*/**', action: 'ignore' },
              ],
            },
      ],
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
