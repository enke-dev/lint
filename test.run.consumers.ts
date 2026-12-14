import { deepStrictEqual, ok } from 'node:assert';
import { execFile } from 'node:child_process';
import { cp, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, relative } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { promisify } from 'node:util';

// Installs the packed package into the fixture projects in `test/consumers/` the way consumers
// do, once per package manager, so missing dependencies, broken exports and strict (pnpm) or
// different (bun) node_modules layouts surface before a release.
// Limit the package managers with e.g. `CONSUMER_PMS=pnpm,bun`.

type PackageManager = 'npm' | 'pnpm' | 'bun';

interface ExecResult {
  stdout: string;
  stderr: string;
}

interface LintResult {
  filePath: string;
  messages: { ruleId: string | null; message: string; fatal?: boolean }[];
}

interface Run {
  // eslint config `eslint.<config>.config.ts`, or the written stylelint config
  config: string;
  tool?: 'eslint' | 'stylelint';
  // directories expected to lint without any message
  clean: string[];
  // files expected to report at least these rules
  flawed: Record<string, string[]>;
}

interface Project {
  name: string;
  // picks the README install commands this project runs
  installs: (packages: readonly string[]) => boolean;
  // installed besides, as consumers have them anyway
  packages?: string[];
  runs: Run[];
}

const exec = promisify(execFile);

// as documented in the README
const prettierConfig = `import config from '@enke.dev/lint/prettier.config.js';

export default config;
`;
const stylelintConfig = `// @ts-check

import { defineConfig } from '@enke.dev/lint/stylelint.config.js';

export default defineConfig({ cssCustomPropertyPrefix: 'consumer' });
`;

// a hanging registry or linter fails the run instead of stalling it
const installTimeout = 300_000;
const lintTimeout = 120_000;

const installCommands: Record<PackageManager, (packages: string[]) => [string, string[]]> = {
  npm: packages => [
    'npm',
    [
      'install',
      '--save-dev',
      '--no-audit',
      '--no-fund',
      '--fetch-timeout=30000',
      '--fetch-retries=4',
      ...packages,
    ],
  ],
  // a devDependency, found on the PATH of package scripts; takes settings only via `--config.`
  pnpm: packages => [
    'pnpm',
    ['add', '--save-dev', '--config.fetch-timeout=30000', '--config.fetch-retries=4', ...packages],
  ],
  // has no fetch timeout or retry options
  bun: packages => ['bun', ['add', '--dev', ...packages]],
};

// the README's install commands, e.g. `npm i -D jiti typescript@6.0.3 # comment`
const readme = await readFile('README.md', 'utf-8');
const readmeInstalls = [...readme.matchAll(/^npm i -D ([^#\n]+)/gm)].map(([, packages]) =>
  packages.trim().split(/\s+/)
);
const isReact = (name: string) => /react|next/.test(name);

const manifest = JSON.parse(await readFile('package.json', 'utf-8')) as Record<
  'peerDependencies' | 'optionalDependencies' | 'devDependencies',
  Record<string, string | undefined>
>;

// the ranges this package declares, so consumers get what the README promises
function withVersion(name: string): string {
  const version =
    manifest.peerDependencies[name] ??
    manifest.optionalDependencies[name] ??
    manifest.devDependencies[name];
  ok(version, `no version of ${name} in package.json`);
  return `${name}@${version}`;
}

const libraryFlawed = {
  'flawed/index.ts': ['n/file-extension-in-import', 'n/prefer-node-protocol'],
  'flawed/data.json': ['json/no-duplicate-keys'],
};
const litFlawed = {
  ...libraryFlawed,
  'flawed/component.ts': ['html/no-duplicate-id', 'lit/no-duplicate-template-bindings'],
  'flawed/index.html': ['html/no-duplicate-id'],
};
const reactFlawed = [
  'n/file-extension-in-import',
  'react-hooks/rules-of-hooks',
  'jsx-a11y-x/alt-text',
  '@eslint-react/no-missing-key',
];
const nextFlawed = ['import/extensions', '@next/next/no-img-element'];
const stylesFlawed = [
  'order/properties-order',
  'custom-property-pattern',
  'no-duplicate-selectors',
];

// same as without type information, plus a type-aware rule on the given file
function withTypeChecked(
  flawed: Record<string, string[]>,
  file: string,
  ruleId: string
): Record<string, string[]> {
  return { ...flawed, [file]: [...(flawed[file] ?? []), ruleId] };
}

const libraryPresets = [
  { preset: 'node-library', clean: ['src'], flawed: libraryFlawed },
  // `bun:` builtins only resolve with the bun runtime
  { preset: 'bun-library', clean: ['src', 'bun'], flawed: libraryFlawed },
  { preset: 'lit-app', clean: ['src'], flawed: litFlawed },
];

const projects: Project[] = [
  {
    name: 'library',
    // without the optional React / Next.js peers, which the other presets must not need
    installs: packages => !packages.some(isReact),
    packages: ['lit', '@types/bun'],
    runs: [
      ...libraryPresets.flatMap(({ preset, clean, flawed }): Run[] => [
        { config: preset, clean, flawed },
        {
          config: `${preset}-type-checked`,
          clean,
          flawed: withTypeChecked(
            flawed,
            'flawed/index.ts',
            '@typescript-eslint/no-floating-promises'
          ),
        },
      ]),
      // deprecated, but still in use
      ...['default', 'frontend'].map(config => ({ config, clean: ['src'], flawed: litFlawed })),
      {
        config: 'stylelint',
        tool: 'stylelint',
        clean: ['src'],
        flawed: { 'flawed/styles.css': stylesFlawed },
      },
    ],
  },
  {
    name: 'react',
    installs: packages => !packages.includes('stylelint'),
    packages: [withVersion('react'), withVersion('@types/react')],
    runs: [
      { config: 'react-app', clean: ['src'], flawed: { 'flawed/react.tsx': reactFlawed } },
      {
        config: 'react-app-type-checked',
        clean: ['src'],
        flawed: withTypeChecked(
          { 'flawed/react.tsx': reactFlawed },
          'flawed/react.tsx',
          '@eslint-react/no-leaked-conditional-rendering'
        ),
      },
      ...['next-app', 'next-app-type-checked'].map(config => ({
        config,
        clean: ['app'],
        flawed: { 'flawed/next.tsx': nextFlawed },
      })),
    ],
  },
];

// as released: built into `dist/`, packed with the published files only (by npm, which publishes)
async function pack(directory: string): Promise<string> {
  await exec('bun', ['run', 'build']);
  const { stdout } = await exec('npm', [
    'pack',
    '--json',
    '--ignore-scripts',
    '--pack-destination',
    directory,
  ]);
  const [{ filename }] = JSON.parse(stdout) as { filename: string }[];
  return join(directory, filename);
}

// runs a binary of the consumer, tolerating the exit code meaning lint problems only
async function run(cwd: string, bin: string, args: string[], problemsCode: number) {
  const options = { cwd, maxBuffer: 1 << 24, timeout: lintTimeout };
  return exec(join(cwd, 'node_modules/.bin', bin), args, options).catch(
    (error: ExecResult & { code?: number }) => {
      if (error.code === problemsCode) {
        return error;
      }
      throw error;
    }
  );
}

async function eslint(cwd: string, config: string, paths: string[]): Promise<LintResult[]> {
  const args = ['-c', `eslint.${config}.config.ts`, '-f', 'json', ...paths];
  const { stdout } = await run(cwd, 'eslint', args, 1);
  return JSON.parse(stdout) as LintResult[];
}

async function stylelint(cwd: string, paths: string[]): Promise<LintResult[]> {
  const globs = paths.map(path => (extname(path) ? path : `${path}/**/*.css`));
  const { stdout, stderr } = await run(cwd, 'stylelint', ['--formatter', 'json', ...globs], 2);
  // the report goes to stderr as soon as there are problems
  const results = JSON.parse(stdout || stderr) as {
    source: string;
    warnings: { rule: string; text: string }[];
    invalidOptionWarnings: { text: string }[];
  }[];
  return results.map(({ source, warnings, invalidOptionWarnings }) => ({
    filePath: source,
    messages: [
      ...invalidOptionWarnings.map(({ text }) => ({ ruleId: null, message: text, fatal: true })),
      ...warnings.map(({ rule, text }) => ({ ruleId: rule, message: text })),
    ],
  }));
}

const packageManagers = (process.env.CONSUMER_PMS ?? 'npm,pnpm,bun').split(',') as PackageManager[];
// resolved, as eslint reports real paths (macOS links /var to /private/var)
const workspace = await realpath(await mkdtemp(join(tmpdir(), 'enke-lint-consumers-')));
const cleanUp = () => rm(workspace, { recursive: true, force: true });
// no tests, so no hooks, when packing fails
const tarball = await pack(workspace).catch(async (error: unknown) => {
  await cleanUp();
  throw error;
});

after(cleanUp);

// package managers side by side, each in its own directories
describe('consumers', { concurrency: true }, () => {
  packageManagers.forEach(packageManager => {
    describe(packageManager, () => {
      projects.forEach(({ name, installs, packages = [], runs }) => {
        describe(name, () => {
          const cwd = join(workspace, `${packageManager}-${name}`);

          before(async () => {
            await cp(join('test/consumers', name), cwd, { recursive: true });
            // written here, as the package does not resolve in the fixture within this repo
            await writeFile(join(cwd, 'prettier.config.js'), prettierConfig);
            await writeFile(join(cwd, 'stylelint.config.js'), stylelintConfig);
            const commands = [...readmeInstalls.filter(installs), packages].filter(
              command => command.length > 0
            );
            // one after another, as a consumer would run them
            await commands.reduce(async (previous, command) => {
              await previous;
              const [bin, args] = installCommands[packageManager](
                command.map(name => (name === '@enke.dev/lint' ? tarball : name))
              );
              await exec(bin, args, { cwd, timeout: installTimeout });
            }, Promise.resolve());
          });

          runs.forEach(({ config, tool = 'eslint', clean, flawed }) => {
            it(config, async () => {
              const paths = [...clean, ...Object.keys(flawed)];
              const results = await (tool === 'stylelint'
                ? stylelint(cwd, paths)
                : eslint(cwd, config, paths));
              const files = results.map(({ filePath }) => relative(cwd, filePath));
              ok(files.length > Object.keys(flawed).length, `nothing clean linted: ${files}`);
              results.forEach(({ filePath, messages }) => {
                const file = relative(cwd, filePath);
                const ruleIds = messages.map(({ ruleId, message }) => ruleId ?? message);
                deepStrictEqual(
                  messages.filter(({ fatal }) => fatal),
                  [],
                  `${file} failed to parse`
                );
                deepStrictEqual(
                  (flawed[file] ?? []).filter(ruleId => !ruleIds.includes(ruleId)),
                  [],
                  `${file} misses expected rules, got ${ruleIds}`
                );
                if (!(file in flawed)) {
                  deepStrictEqual(ruleIds, [], `${file} should be clean`);
                }
              });
            });
          });
        });
      });
    });
  });
});
