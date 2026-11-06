import { spawnSync } from 'node:child_process';
import { lstat, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  inspectBuild,
  inspectFile,
  inspectMessage,
} from './repository-policy.mjs';

function git(args, root) {
  const result = spawnSync('git', args, {
    cwd: root,
    windowsHide: true,
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error || result.status !== 0)
    throw new Error(`Git ${args[0]} failed.`);
  return result.stdout;
}
const paths = (value) => value.toString('utf8').split('\0').filter(Boolean);

export async function checkRepository(mode, root, argument) {
  if (mode === 'build') return inspectBuild(root);
  if (mode === 'message')
    return inspectMessage(await readFile(resolve(root, argument), 'utf8'));
  const issues = [];
  let entries;
  if (mode === 'worktree') {
    entries = [
      ...new Set(
        paths(
          git(
            ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
            root,
          ),
        ),
      ),
    ].map((path) => ({ path }));
  } else {
    const changed = new Set(
      paths(
        git(
          mode === 'staged'
            ? ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z']
            : [
                'diff-tree',
                '--root',
                '--no-commit-id',
                '--name-only',
                '--diff-filter=ACMR',
                '-r',
                '-z',
                'HEAD',
              ],
          root,
        ),
      ),
    );
    const objects = paths(
      git(
        mode === 'staged'
          ? ['ls-files', '--stage', '-z']
          : ['ls-tree', '-r', '-z', '--full-tree', 'HEAD'],
        root,
      ),
    );
    entries = objects
      .map((entry) => {
        const separator = entry.indexOf('\t');
        const metadata = entry.slice(0, separator);
        const path = entry.slice(separator + 1);
        const parts = metadata.split(' ');
        if (mode === 'staged' && parts[2] !== '0')
          throw new Error('Resolve unmerged index entries before committing.');
        return {
          path,
          hash: parts[mode === 'staged' ? 1 : 2],
          symlink: parts[0] === '120000',
        };
      })
      .filter(({ path }) => changed.has(path));
  }
  let prettier;
  let formatOptions;
  if (mode === 'staged' && entries.length) {
    prettier = await import('prettier');
    formatOptions = JSON.parse(
      git(['show', ':.prettierrc.json'], root).toString('utf8'),
    );
  }
  for (const { path, hash, symlink } of entries) {
    let content;
    try {
      if (
        symlink ||
        (!hash && (await lstat(resolve(root, path))).isSymbolicLink())
      ) {
        issues.push({
          path,
          line: 1,
          rule: 'source-link',
          message:
            'Review symbolic links explicitly; repository checks do not follow them.',
        });
        continue;
      }
      content = hash
        ? git(['cat-file', 'blob', hash], root)
        : await readFile(resolve(root, path));
    } catch (error) {
      if (mode === 'worktree' && error.code === 'ENOENT') continue;
      throw error;
    }
    const findings = inspectFile(path, content);
    issues.push(...findings);
    if (
      prettier &&
      !findings.length &&
      !content.includes(0) &&
      path !== 'pnpm-lock.yaml'
    ) {
      const { inferredParser } = await prettier.getFileInfo(path, {
        resolveConfig: false,
      });
      if (inferredParser) {
        try {
          const text = content.toString('utf8');
          if (
            (await prettier.format(text, {
              ...formatOptions,
              filepath: path,
              endOfLine: 'lf',
            })) !== text
          )
            issues.push({
              path,
              line: 1,
              rule: 'staged-format',
              message:
                'Format and re-stage this file. The staged contents were checked.',
            });
        } catch {
          issues.push({
            path,
            line: 1,
            rule: 'staged-parse',
            message: 'The staged file could not be parsed by the formatter.',
          });
        }
      }
    }
  }
  if (mode === 'committed')
    issues.push(
      ...inspectMessage(
        git(['show', '-s', '--format=%B', 'HEAD'], root).toString('utf8'),
      ),
    );
  if (mode !== 'worktree') {
    const whitespace = spawnSync(
      'git',
      mode === 'staged'
        ? ['diff', '--cached', '--check']
        : ['show', '--format=', '--check', 'HEAD'],
      { cwd: root, windowsHide: true },
    );
    if (whitespace.status !== 0)
      issues.push({
        path: mode,
        line: 1,
        rule: 'whitespace',
        message: 'Git reports whitespace errors. Inspect the diff locally.',
      });
  }
  return issues;
}

export async function run(args = process.argv.slice(2)) {
  const [mode = 'worktree', argument] = args;
  if (
    !['worktree', 'staged', 'committed', 'message', 'build'].includes(mode) ||
    (mode === 'message' && !argument)
  )
    throw new Error(
      'Usage: repository-check.mjs [worktree|staged|committed|message <file>|build]',
    );
  const root = git(['rev-parse', '--show-toplevel']).toString('utf8').trim();
  const issues = await checkRepository(mode, root, argument);
  for (const issue of issues)
    process.stderr.write(
      `${JSON.stringify(issue.path)}:${issue.line} [${issue.rule}] ${issue.message}\n`,
    );
  if (issues.length) {
    process.stderr.write(
      `Repository ${mode} check: ${issues.length} issue(s).${mode === 'committed' ? ' The commit already exists; no history was modified.' : ''}\n`,
    );
    process.exitCode = 1;
  } else process.stdout.write(`Repository ${mode} check passed.\n`);
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  try {
    await run();
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
