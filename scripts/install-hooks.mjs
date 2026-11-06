import { spawnSync } from 'node:child_process';
import { chmod, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

function git(args, optional = false) {
  const result = spawnSync('git', args, {
    encoding: 'utf8',
    windowsHide: true,
  });
  if (
    result.error ||
    (result.status !== 0 && !(optional && result.status === 1))
  )
    throw new Error(`Git ${args[0]} failed.`);
  return result.stdout.trim();
}
const root = git(['rev-parse', '--show-toplevel']);
if (resolve(root) !== process.cwd())
  throw new Error('Install hooks from the repository root.');
const configured = git(['config', '--get', 'core.hooksPath'], true);
if (configured && resolve(root, configured) !== resolve(root, '.githooks'))
  throw new Error(
    'An existing hooksPath is configured. Integrate the repository hooks there instead of overwriting it.',
  );
if (!configured) {
  const previous = resolve(root, git(['rev-parse', '--git-path', 'hooks']));
  const active = (await readdir(previous)).filter(
    (name) => !name.endsWith('.sample'),
  );
  if (active.length)
    throw new Error(
      'Existing local hooks found. Review and integrate them before installation.',
    );
}
for (const name of ['pre-commit', 'commit-msg', 'post-commit', 'pre-push'])
  await chmod(resolve(root, '.githooks', name), 0o755);
git(['config', '--local', 'core.hooksPath', '.githooks']);
process.stdout.write(
  'Repository hooks installed locally. No commit, index or identity was changed.\n',
);
