import { readdir, readFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import { parseEnv } from 'node:util';

const artifacts =
  /(?:^|\/)(?:node_modules|dist|coverage|test-results|playwright-report|backups)(?:\/|$)|\.(?:log|tsbuildinfo|pfx|p12)$|(?:^|\/)(?:orbit-(?:backup|export).*|.*\.backup)\.json$/i;
const privateEnvironment = /(?:^|\/)\.env(?:\..*)?$/;
const legalNotice =
  /(?:^|\/)(?:licenses\/|licen[cs]e(?:\.|$)|copying(?:\.|$)|notice(?:\.|$))/i;
const productSource =
  /^(?:src\/|shared\/|service-worker\/|public\/|index\.html$)/;
const generatorCredit =
  /\b(?:generated|created|built|made)\s+(?:by|with)\s+(?:AI|ChatGPT|OpenAI|Codex|Claude|Copilot|Lovable|v0|Bolt|Replit|Cursor)\b/i;
const credentialPatterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|AKIA[A-Z0-9]{16})\b/,
];

export function inspectFile(path, content) {
  const issues = [];
  const add = (rule, message, offset = 0) =>
    issues.push({
      path,
      rule,
      line: content.subarray(0, offset).toString('utf8').split('\n').length,
      message,
    });
  if (
    artifacts.test(path) ||
    (privateEnvironment.test(path) && path !== '.env.example')
  )
    add(
      'private-or-generated-file',
      'Keep local data, environment files and generated artifacts out of Git.',
    );
  if (content.includes(0)) return issues;
  const text = content.toString('utf8');
  for (const pattern of credentialPatterns) {
    const match = pattern.exec(text);
    if (match)
      add(
        'credential',
        'Potential credential found; review locally. Matched content is never printed.',
        Buffer.byteLength(text.slice(0, match.index)),
      );
  }
  for (const match of text.matchAll(
    /^[ \t]*(?:SMTP_PASSWORD|MYSQL_PASSWORD|VAPID_PRIVATE_KEY)[ \t]*=[ \t]*([^\r\n]*)/gm,
  )) {
    const value = match[1].trim().replace(/^(["'])(.*)\1$/, '$2');
    if (
      value &&
      !/^(?:orbit-local-(?:only|root)|<[^>]+>|CHANGEME|REPLACE_ME)$/.test(value)
    )
      add(
        'credential',
        'Potential credential found; review locally. Matched content is never printed.',
        Buffer.byteLength(text.slice(0, match.index)),
      );
  }
  if (productSource.test(path) && !legalNotice.test(path)) {
    const match = generatorCredit.exec(text);
    if (match)
      add(
        'generator-credit',
        'Remove promotional generator credits from product code; retain required legal notices.',
        Buffer.byteLength(text.slice(0, match.index)),
      );
    if (/<meta\s+[^>]*name\s*=\s*["']generator["']/i.test(text))
      add(
        'generator-metadata',
        'Unnecessary generator metadata in the product.',
      );
  }
  return issues;
}

export function inspectMessage(message) {
  const subject =
    message
      .split(/\r?\n/)
      .find((line) => line.trim() && !line.startsWith('#')) ?? '';
  if (/^(?:Merge .+|Revert ".+"|(?:fixup|squash)! .+)$/.test(subject))
    return [];
  return /^(?:feat|fix|refactor|chore|docs|test|build|ci|perf|style|revert)(?:\([a-z0-9][a-z0-9./_-]*\))?!?: \S.{2,}$/.test(
    subject,
  ) && subject.length <= 100
    ? []
    : [
        {
          path: 'commit message',
          line: 1,
          rule: 'commit-subject',
          message:
            'Use a descriptive subject of up to 100 characters: type(scope): description. Merge, revert and fixup messages are accepted.',
        },
      ];
}

export async function inspectBuild(root, directory = 'dist') {
  const folder = resolve(root, directory);
  const issues = [];
  const secrets = [];
  try {
    const env = parseEnv(await readFile(resolve(root, '.env'), 'utf8'));
    for (const name of ['MYSQL_PASSWORD', 'SMTP_PASSWORD', 'VAPID_PRIVATE_KEY'])
      if (env[name]?.length >= 8) secrets.push([name, env[name]]);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  async function walk(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const file = resolve(current, entry.name);
      const path = relative(folder, file).replaceAll('\\', '/');
      if (entry.isSymbolicLink()) {
        issues.push({
          path,
          line: 1,
          rule: 'build-link',
          message: 'Unexpected symbolic link in production output.',
        });
        continue;
      }
      if (entry.isDirectory()) {
        await walk(file);
        continue;
      }
      if (!entry.isFile()) continue;
      const content = await readFile(file);
      issues.push(
        ...inspectFile(
          path.startsWith('licenses/') ? path : `public/${path}`,
          content,
        ),
      );
      if (
        /\.(?:map|ts|tsx|log)$/.test(path) ||
        /(?:^|\/)(?:src|server|tests|docs|\.git)(?:\/|$)/.test(path)
      )
        issues.push({
          path,
          line: 1,
          rule: 'build-artifact',
          message: 'Unexpected development content in production output.',
        });
      if (!content.includes(0))
        for (const [name, value] of secrets)
          if (content.includes(Buffer.from(value)))
            issues.push({
              path,
              line: 1,
              rule: 'build-secret',
              message: `${name} must remain server-side; its value is not printed.`,
            });
    }
  }
  await walk(folder);
  for (const required of [
    'index.html',
    'manifest.webmanifest',
    'sw.js',
    'licenses/dependencies.txt',
    'licenses/orbit-LICENSE.txt',
    'licenses/geist-OFL.txt',
    'licenses/bricolage-grotesque-OFL.txt',
    'licenses/workbox-LICENSE.txt',
  ]) {
    try {
      await readFile(resolve(folder, required));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      issues.push({
        path: required,
        line: 1,
        rule: 'build-missing',
        message: 'Required app asset or license notice is missing.',
      });
    }
  }
  for (const [name, sourcePath] of [
    ['orbit-LICENSE.txt', 'LICENSE'],
    ['geist-OFL.txt', 'public/licenses/geist-OFL.txt'],
    [
      'bricolage-grotesque-OFL.txt',
      'public/licenses/bricolage-grotesque-OFL.txt',
    ],
    ['workbox-LICENSE.txt', 'public/licenses/workbox-LICENSE.txt'],
  ]) {
    try {
      const [source, built] = await Promise.all([
        readFile(resolve(root, sourcePath)),
        readFile(resolve(folder, 'licenses', name)),
      ]);
      if (!source.equals(built))
        issues.push({
          path: `licenses/${name}`,
          line: 1,
          rule: 'license-integrity',
          message: 'The distributed legal notice must remain intact.',
        });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return issues;
}
