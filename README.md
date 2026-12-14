# @enke.dev/lint

A very opinionated Eslint and Prettier configuration for JavaScript and TypeScript projects.\
It also includes an experimental Stylelint configuration for CSS, SASS and SCSS files.

In the near future this might hold a configuration for [Oxlint](https://oxc.rs/docs/guide/usage/linter.html) as well.

## Install packages

Make sure to install the necessary peer dependencies:

```bash
npm i -D @enke.dev/lint eslint prettier @awmottaz/prettier-plugin-void-html
```

For Typescript support, additionally install:

```bash
npm i -D jiti typescript@6.0.3 typescript-eslint
```

Versions are given where the latest release is not supported yet. These commands are run as is by the [consumer tests](#development), with npm, pnpm and bun.

For React and Next.js support (the `react` / `next` configs and the `reactApp` / `nextApp` presets), additionally install:

```bash
npm i -D @eslint-react/eslint-plugin eslint-plugin-react-hooks eslint-plugin-jsx-a11y-x
npm i -D @next/eslint-plugin-next # Next.js only
```

## Prepare Eslint config

Create a `eslint.config.js` (or `eslint.config.ts`) file in the root of your project. There are three ways to consume the configuration, from least to most control: the legacy all-in-one config, a ready-made preset, or the individual single configs.

> [!NOTE]
> Using Typescript may require the root directory where to find the `tsconfig.json` to be specified.\
> Therefore, a convenience function `setTsConfigRootDir` is provided to configure this option globally.

### 1. Legacy config

> [!WARNING]
> The default export is **deprecated**. It bundles `node` + `lit` + `html` + `json` and additionally assumes gitignore-based ignores — an assumption that does not hold for every project. Prefer a [preset](#2-presets) or [single configs](#3-single-configs).

```js
import config from '@enke.dev/lint';

export default config;
```

### 2. Presets

Ready-made combinations for common project types. Import the one that matches your project and export it directly:

```ts
import { litApp } from '@enke.dev/lint/eslint/presets/lit-app';

export default litApp;
```

Available presets:

| Preset                                       | Import name   | Bundles                             |
| -------------------------------------------- | ------------- | ----------------------------------- |
| `@enke.dev/lint/eslint/presets/lit-app`      | `litApp`      | `node` + `lit` + `html` + `json`    |
| `@enke.dev/lint/eslint/presets/node-library` | `nodeLibrary` | `node` + `json`                     |
| `@enke.dev/lint/eslint/presets/bun-library`  | `bunLibrary`  | `bun` + `json`                      |
| `@enke.dev/lint/eslint/presets/react-app`    | `reactApp`    | `node`¹ + `react` + `json`          |
| `@enke.dev/lint/eslint/presets/next-app`     | `nextApp`     | `node`¹ + `react` + `next` + `json` |

¹ Relative imports differ by preset: `reactApp` requires the extension tsc emits, `.js` (`./Button.js`), or `.jsx` with `jsx: preserve`. `nextApp` forbids extensions (`./Button`), as is common in Next.js apps — Turbopack does not resolve `.js` specifiers to `.ts` sources. Path aliases from the `tsconfig.json` (e.g. `@/*`) resolve as usual. Files of packages keep their extension (`some-package/dist/de.js`), as exports maps resolve them literally.

> [!NOTE]
> The `frontend` preset (`@enke.dev/lint/eslint/presets/frontend`) is **deprecated** and was renamed to `litApp`; it remains available as an alias for now.

Presets are flat config arrays, so they can be extended — e.g. to point the TypeScript parser at your `tsconfig.json`:

```ts
import { defineConfig } from 'eslint/config';

import { setTsConfigRootDir } from '@enke.dev/lint';
import { litApp } from '@enke.dev/lint/eslint/presets/lit-app';

export default defineConfig([...litApp, setTsConfigRootDir(import.meta.dirname)]);
```

### 3. Single configs

For full control, compose the individual chunks yourself. Each is a flat config array; spread the ones you need:

```ts
import { defineConfig } from 'eslint/config';

import { bun } from '@enke.dev/lint/eslint/bun';
import { html } from '@enke.dev/lint/eslint/html';
import { json } from '@enke.dev/lint/eslint/json';
import { lit } from '@enke.dev/lint/eslint/lit';

export default defineConfig([
  ...bun, // TypeScript + import rules, bun module resolver
  ...lit, // web components, lit and inline-html linting
  ...html, // standalone .html files
  ...json, // .json files
]);
```

Available configs:

| Import                        | Name    | Applies to                          | Notes                                                                                                                                   |
| ----------------------------- | ------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `@enke.dev/lint/eslint/node`  | `node`  | `**/*.js`, `*.ts` (`.jsx`, `.tsx`)² | Base TS/import rules, node resolver.                                                                                                    |
| `@enke.dev/lint/eslint/bun`   | `bun`   | `**/*.js`, `*.ts` (`.jsx`, `.tsx`)² | Same base, bun resolver (resolves `bun:test`, `bun:sqlite`, …).                                                                         |
| `@enke.dev/lint/eslint/lit`   | `lit`   | `**/*.js`, `*.ts`                   | Web components, lit, a11y and inline-html rules.                                                                                        |
| `@enke.dev/lint/eslint/react` | `react` | `**/*.{js,jsx,ts,tsx}`              | [@eslint-react](https://eslint-react.xyz), react-hooks and [jsx-a11y-x](https://github.com/es-tooling/eslint-plugin-jsx-a11y-x) rules³. |
| `@enke.dev/lint/eslint/next`  | `next`  | `**/*.{js,jsx,ts,tsx}`              | Next.js `core-web-vitals` rules; ignores `.next/`, `next-env.d.ts` (nested) and the root `out/`.                                        |
| `@enke.dev/lint/eslint/html`  | `html`  | `**/*.html`                         | Standalone HTML files.                                                                                                                  |
| `@enke.dev/lint/eslint/json`  | `json`  | `**/*.json`                         | JSON files.                                                                                                                             |

> [!NOTE]
> `node` and `bun` differ only by the import resolver — pick one.

² `.jsx` / `.tsx` only when created with the `jsx` option, see [Custom base](#custom-base).\
³ In tests and fixtures (`*.test.*`, `*.spec.*`, `__tests__/`, `fixtures/`, `fixtures.*`, `*.fixtures.*`) `react-hooks/rules-of-hooks` is off, as e.g. the `use` callback of a Playwright fixture would pass for React's `use` hook.

#### Custom base

`node` and `bun` are also available as factories, `createNode()` and `createBun()`, taking these options:

| Option             | Default    | Effect                                                                                                                                                   |
| ------------------ | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `typeChecked`      | `false`    | Type-aware rules, see [Type-aware linting](#type-aware-linting).                                                                                         |
| `jsx`              | `false`    | Lint `.jsx` / `.tsx` files as well.                                                                                                                      |
| `importExtensions` | `'always'` | Relative imports (static and dynamic) end with the emitted extension, `.js` or `.jsx`; `'never'` forbids script extensions, except on files of packages. |

`react` and `next` bring rules only, so combine them with a base covering `.jsx` / `.tsx` — e.g. a Next.js app with its own chunks:

```ts
import { defineConfig } from 'eslint/config';

import { json } from '@enke.dev/lint/eslint/json';
import { next } from '@enke.dev/lint/eslint/next';
import { createNode } from '@enke.dev/lint/eslint/node';
import { react } from '@enke.dev/lint/eslint/react';

export default defineConfig([
  ...createNode({ jsx: true, importExtensions: 'never' }),
  ...react,
  ...next,
  ...json,
]);
```

### Type-aware linting

By default the rules are syntactic only (typescript-eslint `strict` + `stylistic`), so no `tsconfig` is required. Every TypeScript base — the `node` / `bun` single configs and all presets — and the `react` config additionally ship a **type-checked** variant that enables the type-aware rule sets (`strictTypeChecked` + `stylisticTypeChecked`, e.g. `no-floating-promises`, `no-misused-promises`, `await-thenable`). Two common idioms stay allowed: numbers and booleans in template literals, and void returned from an arrow shorthand (`onClick={() => setOpen(false)}`).

Each variant is an extra export from the same module — just add the `TypeChecked` suffix:

| Base          | Type-checked variant     | Import from                                  |
| ------------- | ------------------------ | -------------------------------------------- |
| `node`        | `nodeTypeChecked`        | `@enke.dev/lint/eslint/node`                 |
| `bun`         | `bunTypeChecked`         | `@enke.dev/lint/eslint/bun`                  |
| `litApp`      | `litAppTypeChecked`      | `@enke.dev/lint/eslint/presets/lit-app`      |
| `nodeLibrary` | `nodeLibraryTypeChecked` | `@enke.dev/lint/eslint/presets/node-library` |
| `bunLibrary`  | `bunLibraryTypeChecked`  | `@enke.dev/lint/eslint/presets/bun-library`  |
| `reactApp`    | `reactAppTypeChecked`    | `@enke.dev/lint/eslint/presets/react-app`    |
| `nextApp`     | `nextAppTypeChecked`     | `@enke.dev/lint/eslint/presets/next-app`     |

```ts
import { litAppTypeChecked } from '@enke.dev/lint/eslint/presets/lit-app';

export default litAppTypeChecked;
```

`react` is no base but an add-on: its variant `reactTypeChecked` (`@enke.dev/lint/eslint/react`) adds rules needing type information, so it has to be combined with a type-checked base, e.g. `[...createNode({ jsx: true, typeChecked: true }), ...reactTypeChecked]`.

> [!WARNING]
> Type-aware rules require a TypeScript program. The variants enable `projectService`, which auto-discovers the nearest `tsconfig.json` — but any file **not** covered by one (stray configs, generated JS) will error unless you configure [`parserOptions.projectService.allowDefaultProject`](https://typescript-eslint.io/packages/parser/#projectservice). Type-aware linting is also noticeably slower.

### Using Monorepos

The VSCode Eslint plugin can be configured to pick up packages correctly by updating your `settings.json`, e.g.:

```json
{
  "eslint.workingDirectories": ["./packages/*"]
}
```

## Prepare Prettier config

A [shared prettier configuration](https://prettier.io/docs/sharing-configurations) can be used by creating a `prettier.config.js` (or `prettier.config.ts`) file in the root of your project with the following content:

```js
import config from '@enke.dev/lint/prettier.config.js';

export default config;
```

## Prepare Stylelint config (experimental)

Uses some common presets and can be used in CSS, SASS and SCSS files.\
It will enforce a specific property order and specific custom property prefixes if configured.

As this is totally opt-in, all necessary dependencies must be installed first:

```bash
npm i -D @enke.dev/lint stylelint stylelint-config-standard-scss stylelint-order
```

Create a `stylelint.config.js` file in the root of your project and add the following content:

```js
// @ts-check

import { defineConfig } from '@enke.dev/lint/stylelint.config.js';

export default defineConfig({ cssCustomPropertyPrefix: 'your-prefix' });
```

For now, [no TypeScript support](https://github.com/stylelint/stylelint/issues/4940) is possible.

## Development

Prerequisites:

- **[bun](https://bun.sh/)** — the package manager, version pinned in `packageManager`; install it globally (`curl -fsSL https://bun.sh/install | bash`), then `bun install`.
- **Node** — version pinned in [`.node-version`](.node-version) (use `nvm`/`fnm` to match it), for the `test:node` and `test:consumers` suites.

This repo self-tests the configuration by linting itself: `bun run lint`.\
Therefore, a `test.eslint.config.ts` is used.

And additionally, naive tests are in place to check that the linter actually finds issues: `bun run test`.\
This runs three suites:

- `bun run test:node` — the native Node test runner against obviously faulty code in the `test` directory (default/legacy config, prettier, stylelint).
- `bun run test:bun` — the bun test runner (`test.run.bun.ts`), which exercises the `bun` and type-checked configs against the source directly (bun resolves `.js`→`.ts`, so no build is needed).
- `bun run test:consumers` — packs the package and installs it into the fixture projects in [`test/consumers/`](test/consumers/) with npm, pnpm and bun (`test.run.consumers.ts`), as described in [Install packages](#install-packages). Every preset then has to lint the clean sources without any message and report the expected rules on the flawed ones. Needs network access and runs per package manager in CI; limit it locally with e.g. `CONSUMER_PMS=pnpm,bun bun run test:consumers`.
