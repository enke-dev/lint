import { describe, expect, it } from 'bun:test';
import { ESLint } from 'eslint';
import { defineConfig } from 'eslint/config';

import { readFile } from 'node:fs/promises';

import { bun } from './configs/eslint/bun.config.ts';
import { createNode, node, nodeTypeChecked } from './configs/eslint/node.config.ts';
import type { FlatConfig } from './configs/eslint/typescript.config.ts';
import { frontend, frontendTypeChecked } from './presets/eslint/frontend.preset.ts';
import { litApp, litAppTypeChecked } from './presets/eslint/lit-app.preset.ts';
import { nextApp, nextAppTypeChecked } from './presets/eslint/next-app.preset.ts';
import { reactApp, reactAppTypeChecked } from './presets/eslint/react-app.preset.ts';

// Runs under bun so the source configs (which import each other via `.js` specifiers) can be
// imported without a build. Note: the `bun: true` resolver option only changes behaviour under
// the node runtime — bun itself resolves `bun:` builtins regardless — so this suite asserts
// that the bun config accepts idiomatic bun code, plus the type-aware differential.
async function lint(filePath: string, config: FlatConfig): Promise<ESLint.LintResult> {
  const [result] = await new ESLint({ overrideConfigFile: true, overrideConfig: config }).lintFiles(
    [filePath]
  );
  return result;
}

describe('bun config', () => {
  it('lints idiomatic bun code (bun: builtins) without errors', async () => {
    const { errorCount, messages } = await lint('test/test.bun.ts', bun);
    expect(messages.map(message => message.ruleId)).not.toContain('import/no-unresolved');
    expect(errorCount).toBe(0);
  });
});

describe('type-aware linting', () => {
  it('ignores floating promises without type information', async () => {
    const { messages } = await lint('test/test.type-checked.ts', node);
    expect(messages.map(message => message.ruleId)).not.toContain(
      '@typescript-eslint/no-floating-promises'
    );
  });

  it('flags floating promises under the type-checked config', async () => {
    const { messages } = await lint('test/test.type-checked.ts', nodeTypeChecked);
    expect(messages.map(message => message.ruleId)).toContain(
      '@typescript-eslint/no-floating-promises'
    );
  });

  it('allows numbers and booleans in templates and void from arrow shorthands, nothing else', async () => {
    const lines = (await readFile('test/test.type-checked-idioms.ts', 'utf-8')).split('\n');
    const { messages } = await lint('test/test.type-checked-idioms.ts', nodeTypeChecked);
    const rules = [
      '@typescript-eslint/restrict-template-expressions',
      '@typescript-eslint/no-confusing-void-expression',
    ];
    expect(
      messages
        .filter(({ ruleId }) => ruleId !== null && rules.includes(ruleId))
        .map(({ line, ruleId }) => `${lines[line - 1]?.split(' = ')[0]}: ${ruleId}`)
    ).toEqual([
      'export const broken: @typescript-eslint/restrict-template-expressions',
      'export const confusing: @typescript-eslint/no-confusing-void-expression',
    ]);
  });
});

async function ruleIds(filePath: string, config: FlatConfig): Promise<string[]> {
  const { messages } = await lint(filePath, config);
  return messages.map(({ ruleId }) => ruleId ?? '');
}

// `static|dynamic <specifier>` → rule ids of the import-related messages in a fixture
async function importRules(
  filePath: string,
  config: FlatConfig
): Promise<Record<string, string[]>> {
  const importRuleIds = ['n/file-extension-in-import', 'import/extensions', 'import/no-unresolved'];
  const lines = (await readFile(filePath, 'utf-8')).split('\n');
  const { messages } = await lint(filePath, config);
  return messages
    .filter(({ ruleId }) => ruleId !== null && importRuleIds.includes(ruleId))
    .reduce<Record<string, string[]>>((imports, { line, ruleId }) => {
      const source = lines[line - 1] ?? '';
      const key = `${source.includes('import(') ? 'dynamic' : 'static'} ${/'([^']+)'/.exec(source)?.[1]}`;
      return { ...imports, [key]: [...(imports[key] ?? []), ruleId ?? ''] };
    }, {});
}

describe('base config', () => {
  it('leaves .jsx / .tsx files to the jsx option', async () => {
    const { errorCount, messages } = await lint('test/test.react-button.tsx', node);
    expect(errorCount).toBe(0);
    expect(messages.map(({ ruleId }) => ruleId)).toEqual([null]);
  });

  it('requires .js on static and dynamic relative imports by default', async () => {
    expect(await importRules('test/test.imports.ts', node)).toEqual({
      'static ./test.answer': ['n/file-extension-in-import'],
      'dynamic ./test.answer': ['n/file-extension-in-import'],
    });
  });

  it('forbids extensions on static and dynamic relative imports when configured', async () => {
    const config = createNode({ importExtensions: 'never' });
    expect(await importRules('test/test.imports.ts', config)).toEqual({
      'dynamic ./test.answer.js': ['import/extensions'],
    });
  });
});

describe('lit app preset', () => {
  it('keeps `frontend` as deprecated alias', () => {
    expect(frontend).toBe(litApp);
    expect(frontendTypeChecked).toBe(litAppTypeChecked);
  });
});

// @eslint-react rules duplicating react-hooks, which are turned off
const hookDuplicates = ['@eslint-react/rules-of-hooks', '@eslint-react/set-state-in-effect'];

describe('react app preset', () => {
  it('finds component, hook and a11y issues', async () => {
    const ids = await ruleIds('test/test.react.tsx', reactApp);
    expect(ids).toEqual(
      expect.arrayContaining([
        '@eslint-react/no-missing-key',
        'jsx-a11y-x/alt-text',
        'jsx-a11y-x/click-events-have-key-events',
        'jsx-a11y-x/no-static-element-interactions',
        'react-hooks/rules-of-hooks',
        'react-hooks/set-state-in-effect',
      ])
    );
    expect(ids.filter(id => hookDuplicates.includes(id))).toEqual([]);
  });

  it('lints components in .jsx and hooks in .ts / .js files', async () => {
    expect(await ruleIds('test/test.react-list.jsx', reactApp)).toContain(
      '@eslint-react/no-missing-key'
    );
    expect(await ruleIds('test/test.react-hook.ts', reactApp)).toContain(
      'react-hooks/rules-of-hooks'
    );
    expect(await ruleIds('test/test.react-hook.js', reactApp)).toContain(
      'react-hooks/rules-of-hooks'
    );
  });

  it('only skips `rules-of-hooks` in tests, e.g. for the `use` of a Playwright fixture', async () => {
    expect(await ruleIds('test/playwright/test.fixtures.ts', reactApp)).not.toContain(
      'react-hooks/rules-of-hooks'
    );
    expect(await ruleIds('test/e2e/test.component.spec.tsx', reactApp)).toContain(
      'jsx-a11y-x/alt-text'
    );
  });

  it('adds type-aware react rules in the type-checked variant', async () => {
    expect(await ruleIds('test/test.react.tsx', reactApp)).not.toContain(
      '@eslint-react/no-leaked-conditional-rendering'
    );
    expect(await ruleIds('test/test.react.tsx', reactAppTypeChecked)).toContain(
      '@eslint-react/no-leaked-conditional-rendering'
    );
  });

  it('requires .js or .jsx extensions on relative imports', async () => {
    expect(await importRules('test/test.react-imports.tsx', reactApp)).toEqual({
      'static ./test.react-button': ['n/file-extension-in-import'],
      'static ./test.react-button.tsx': ['import/extensions', 'n/file-extension-in-import'],
      'dynamic ./test.react-button': ['n/file-extension-in-import'],
      'dynamic ./test.react-button.tsx': ['import/extensions', 'n/file-extension-in-import'],
    });
  });
});

describe('next app preset', () => {
  // point the pages/app directory lookup at the fixture app
  const settings = { settings: { next: { rootDir: 'test/next/' } } };
  const config = defineConfig([...nextApp, settings]);

  it('finds next issues in app router pages', async () => {
    expect(await ruleIds('test/next/app/page.tsx', config)).toEqual(
      expect.arrayContaining(['@next/next/no-img-element', '@next/next/no-sync-scripts'])
    );
  });

  it('adds type-aware react rules in the type-checked variant', async () => {
    const typeChecked = defineConfig([...nextAppTypeChecked, settings]);
    expect(await ruleIds('test/test.react.tsx', typeChecked)).toEqual(
      expect.arrayContaining([
        '@eslint-react/no-leaked-conditional-rendering',
        '@next/next/no-img-element',
      ])
    );
  });

  it('ignores build output and generated types, nested ones too, except `out/`', async () => {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: config });
    expect(await eslint.isPathIgnored('.next/server/page.js')).toBe(true);
    expect(await eslint.isPathIgnored('apps/web/.next/server/page.js')).toBe(true);
    expect(await eslint.isPathIgnored('out/index.js')).toBe(true);
    // may be sources in a monorepo
    expect(await eslint.isPathIgnored('apps/web/out/index.js')).toBe(false);
    expect(await eslint.isPathIgnored('apps/web/next-env.d.ts')).toBe(true);
    expect(await eslint.isPathIgnored('apps/web/app/page.tsx')).toBe(false);
  });

  it('forbids extensions on relative imports, not on files of packages', async () => {
    expect(await importRules('test/test.react-imports.tsx', config)).toEqual({
      'static ./test.react-button.js': ['import/extensions'],
      'static ./test.react-button.jsx': ['import/extensions'],
      'static ./test.react-button.tsx': ['import/extensions'],
      'dynamic ./test.react-button.js': ['import/extensions'],
      'dynamic ./test.react-button.jsx': ['import/extensions'],
      'dynamic ./test.react-button.tsx': ['import/extensions'],
    });
  });
});
