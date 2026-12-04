import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { format } from 'prettier';
import {
  inspectBuild,
  inspectFile,
  inspectMessage,
} from '../../scripts/repository-policy.mjs';

const repository = fileURLToPath(new URL('../../', import.meta.url));
const hooks = ['pre-commit', 'commit-msg', 'post-commit', 'pre-push'];
const scripts = [
  'repository-policy.mjs',
  'repository-check.mjs',
  'install-hooks.mjs',
];

test('documented and CI production verification command exists', async () => {
  const manifest = JSON.parse(
    await readFile(resolve(repository, 'package.json'), 'utf8'),
  );
  assert.equal(typeof manifest.scripts['test:production'], 'string');
  assert.match(
    manifest.scripts['test:production'],
    /tests\/production\/\*\.test\.ts/,
  );
});

function command(root, program, args) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')),
  );
  return spawnSync(program, args, {
    cwd: root,
    env,
    encoding: 'utf8',
    windowsHide: true,
  });
}
function git(root, ...args) {
  const result = command(root, 'git', args);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
function check(root, mode) {
  return command(root, process.execPath, [
    'scripts/repository-check.mjs',
    mode,
  ]);
}
async function fixture(t, initialize = false) {
  const temporary = await realpath(tmpdir());
  const root = await mkdtemp(resolve(temporary, 'orbit-policy-'));
  t.after(async () => {
    assert.equal(dirname(root), temporary);
    assert.ok(basename(root).startsWith('orbit-policy-'));
    await rm(root, { recursive: true, force: true });
  });
  if (!initialize) return root;
  await mkdir(resolve(root, 'scripts'));
  await mkdir(resolve(root, '.githooks'));
  for (const name of scripts)
    await cp(
      resolve(repository, 'scripts', name),
      resolve(root, 'scripts', name),
    );
  for (const name of hooks)
    await cp(
      resolve(repository, '.githooks', name),
      resolve(root, '.githooks', name),
    );
  await cp(
    resolve(repository, '.prettierrc.json'),
    resolve(root, '.prettierrc.json'),
  );
  // Linux symlinks are files to Git; a trailing slash only ignores directories.
  await writeFile(resolve(root, '.gitignore'), 'node_modules\n');
  await writeFile(
    resolve(root, 'package.json'),
    await format(
      JSON.stringify({
        private: true,
        type: 'module',
        scripts: { 'quality:check': 'node -e "process.exit(0)"' },
      }),
      { filepath: 'package.json', singleQuote: true, trailingComma: 'all' },
    ),
  );
  await symlink(
    resolve(repository, 'node_modules'),
    resolve(root, 'node_modules'),
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  git(root, 'init', '--initial-branch=main');
  git(root, 'config', 'user.name', 'Repository policy test');
  git(root, 'config', 'user.email', 'policy@example.test');
  git(root, 'config', 'commit.gpgsign', 'false');
  git(root, 'config', 'core.autocrlf', 'false');
  return root;
}

test('policy preserves technical references, legal attribution and empty example values', () => {
  for (const [path, text] of [
    ['AGENTS.md', 'Codex and Claude follow these instructions.'],
    ['docs/WORKFLOW.md', 'Created with ChatGPT is an example to review.'],
    ['src/styles.css', 'button { cursor: pointer; }'],
    ['public/licenses/NOTICE.txt', 'Created by OpenAI; required attribution.'],
    [
      '.env.example',
      'SMTP_PASSWORD=\nMAIL_FROM=Orbit <orbit@example.test>\nMYSQL_PASSWORD=orbit-local-only\nVAPID_PRIVATE_KEY=""\n',
    ],
    [
      '.env.example',
      "SMTP_PASSWORD=''\nMYSQL_PASSWORD=<password>\nVAPID_PRIVATE_KEY=REPLACE_ME\n",
    ],
  ])
    assert.deepEqual(inspectFile(path, Buffer.from(text)), [], path);
});

test('policy rejects product credits, secrets and accidental artifacts without disclosing values', () => {
  for (const [path, text, rule] of [
    ['src/page.tsx', '// Built with Lovable\nexport {};', 'generator-credit'],
    [
      'index.html',
      '<meta name="generator" content="builder">',
      'generator-metadata',
    ],
    ['.env', 'PUBLIC_VALUE=not-secret', 'private-or-generated-file'],
    ['test-results/report.json', '{}', 'private-or-generated-file'],
    ['debug.log', 'diagnostic', 'private-or-generated-file'],
    ['orbit-backup-test.json', '{}', 'private-or-generated-file'],
    ['.env.example', 'SMTP_PASSWORD=synthetic-sensitive-value\n', 'credential'],
    ['keys.txt', '-----BEGIN ' + 'PRIVATE KEY-----', 'credential'],
  ]) {
    const issues = inspectFile(path, Buffer.from(text));
    assert.ok(
      issues.some((issue) => issue.rule === rule),
      path,
    );
    assert.ok(!JSON.stringify(issues).includes('synthetic-sensitive-value'));
  }
});

test('commit subjects are descriptive while standard Git messages remain valid', () => {
  for (const message of [
    'fix(reminders): preserve saved units',
    'refactor!: remove obsolete scaffolding',
    'Merge branch feature',
    'Revert "feat: add feature"',
    'fixup! feat: add feature',
    '# comment\n\nchore: audit repository',
  ])
    assert.deepEqual(inspectMessage(message), []);
  for (const message of ['', 'update', 'fix: x', `fix: ${'x'.repeat(100)}`])
    assert.equal(inspectMessage(message)[0].rule, 'commit-subject');
});

test('build inspection rejects leaked secrets and altered legal notices', async (t) => {
  const root = await fixture(t);
  await mkdir(resolve(root, 'dist/licenses'), { recursive: true });
  await mkdir(resolve(root, 'public/licenses'), { recursive: true });
  for (const name of [
    'index.html',
    'manifest.webmanifest',
    'sw.js',
    'licenses/dependencies.txt',
  ])
    await writeFile(resolve(root, 'dist', name), 'fixture\n');
  await writeFile(resolve(root, 'LICENSE'), 'Orbit license\n');
  await writeFile(
    resolve(root, 'dist/licenses/orbit-LICENSE.txt'),
    'Orbit license\n',
  );
  for (const name of [
    'geist-OFL.txt',
    'bricolage-grotesque-OFL.txt',
    'workbox-LICENSE.txt',
  ]) {
    await writeFile(resolve(root, 'public/licenses', name), 'Legal notice\n');
    await writeFile(resolve(root, 'dist/licenses', name), 'Legal notice\n');
  }
  assert.deepEqual(await inspectBuild(root), []);
  await writeFile(
    resolve(root, '.env'),
    'SMTP_PASSWORD=private-fixture-value\n',
  );
  await writeFile(
    resolve(root, 'dist/app.js'),
    'const leaked = "private-fixture-value";',
  );
  await writeFile(resolve(root, 'dist/licenses/geist-OFL.txt'), 'altered\n');
  await writeFile(
    resolve(root, 'dist/licenses/orbit-LICENSE.txt'),
    'altered\n',
  );
  const issues = await inspectBuild(root);
  assert.ok(issues.some((issue) => issue.rule === 'build-secret'));
  assert.ok(issues.some((issue) => issue.rule === 'license-integrity'));
  assert.ok(
    issues.some(
      (issue) =>
        issue.rule === 'license-integrity' &&
        issue.path === 'licenses/orbit-LICENSE.txt',
    ),
  );
  assert.ok(!JSON.stringify(issues).includes('private-fixture-value'));
});

test('native hooks enforce staged contents, messages, immutable commits and pre-push gates', async (t) => {
  const root = await fixture(t, true);
  const install = command(root, process.execPath, [
    'scripts/install-hooks.mjs',
  ]);
  assert.equal(install.status, 0, install.stderr);
  assert.equal(
    git(root, 'config', '--local', '--get', 'core.hooksPath'),
    '.githooks',
  );
  git(root, 'add', '.');
  assert.equal(git(root, 'ls-files', 'node_modules'), '');
  git(root, 'commit', '-m', 'chore: add repository controls');

  await mkdir(resolve(root, 'src'));
  const file = resolve(root, 'src/file with spaces.js');
  await writeFile(file, '// Built with Lovable\nexport const value = 1;\n');
  git(root, 'add', 'src/file with spaces.js');
  await writeFile(file, 'export const value = 1;\n');
  const badCredit = command(root, 'git', ['commit', '-m', 'feat: add sample']);
  assert.notEqual(badCredit.status, 0);
  assert.match(badCredit.stderr, /generator-credit/);

  await writeFile(file, 'export const value=1;\n');
  git(root, 'add', 'src/file with spaces.js');
  await writeFile(file, 'export const value = 1;\n');
  const badFormat = command(root, 'git', ['commit', '-m', 'feat: add sample']);
  assert.notEqual(badFormat.status, 0);
  assert.match(badFormat.stderr, /staged-format/);

  git(root, 'add', 'src/file with spaces.js');
  const badMessage = command(root, 'git', ['commit', '-m', 'update']);
  assert.notEqual(badMessage.status, 0);
  assert.match(badMessage.stderr, /commit-subject/);
  git(root, 'commit', '-m', 'feat: add validated source');
  assert.equal(check(root, 'committed').status, 0);
  assert.equal(git(root, 'status', '--porcelain'), '');

  assert.equal(command(root, 'git', ['hook', 'run', 'pre-push']).status, 0);
  const packagePath = resolve(root, 'package.json');
  const pkg = JSON.parse(await readFile(packagePath, 'utf8'));
  pkg.scripts['quality:check'] = 'node -e "process.exit(9)"';
  await writeFile(packagePath, JSON.stringify(pkg));
  assert.notEqual(command(root, 'git', ['hook', 'run', 'pre-push']).status, 0);
  git(root, 'restore', 'package.json');

  await writeFile(file, '// Built with Lovable\nexport const value = 1;\n');
  git(root, 'add', 'src/file with spaces.js');
  git(
    root,
    '-c',
    'core.hooksPath=absent-test-hooks',
    'commit',
    '-m',
    'test: exercise post-commit rejection',
  );
  const head = git(root, 'rev-parse', 'HEAD');
  const recorded = check(root, 'committed');
  assert.notEqual(recorded.status, 0);
  assert.match(recorded.stderr, /no history was modified/);
  assert.equal(git(root, 'rev-parse', 'HEAD'), head);
  assert.equal(git(root, 'status', '--porcelain'), '');
});

test('installer preserves existing local hooks', async (t) => {
  const root = await fixture(t, true);
  const original = '#!/bin/sh\necho existing\n';
  await writeFile(resolve(root, '.git/hooks/pre-commit'), original);
  const result = command(root, process.execPath, ['scripts/install-hooks.mjs']);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Existing local hooks/);
  assert.equal(
    await readFile(resolve(root, '.git/hooks/pre-commit'), 'utf8'),
    original,
  );
});
