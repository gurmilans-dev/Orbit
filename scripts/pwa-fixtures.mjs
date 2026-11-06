import { cp, readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getManifest } from 'workbox-build';

// Only generated artifacts under test-results are written; tracked production sources stay untouched.
const root = fileURLToPath(
  new URL('../test-results/pwa-builds', import.meta.url),
);
const production = resolve(process.argv[2] ?? 'dist');
await mkdir(root, { recursive: true });
const manifestOptions = {
  globPatterns: ['**/*.{js,css,html,woff,woff2,svg,png,webmanifest}'],
  globIgnores: ['sw.js', 'workbox-*.js'],
  maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
};
const original = await getManifest({
  ...manifestOptions,
  globDirectory: production,
});
const originalRevision = original.manifestEntries.find(
  (entry) => entry.url === 'index.html',
)?.revision;
const worker = await readFile(resolve(production, 'sw.js'), 'utf8');
if (!originalRevision || !worker.includes(originalRevision))
  throw new Error(
    'Production worker must contain the current index.html revision',
  );
for (const version of ['a', 'b']) {
  const directory = resolve(root, version);
  if (dirname(directory) !== root)
    throw new Error('PWA fixture target must remain inside pwa-builds');
  // A previous build's hashed assets must not inflate or mask this build's precache.
  await rm(directory, { recursive: true, force: true });
  await cp(production, directory, { recursive: true });
  const html = await readFile(resolve(directory, 'index.html'), 'utf8');
  await writeFile(
    resolve(directory, 'index.html'),
    html.replace(
      '<head>',
      `<head><meta name="orbit-test-build" content="${version}">`,
    ),
  );
  // Exercise the actual custom worker, including its push/privacy handlers.
  // Only the fixture HTML revision changes between the two production copies.
  const changed = await getManifest({
    ...manifestOptions,
    globDirectory: directory,
  });
  const revision = changed.manifestEntries.find(
    (entry) => entry.url === 'index.html',
  )?.revision;
  if (!revision) throw new Error('Missing fixture HTML revision');
  await writeFile(
    resolve(directory, 'sw.js'),
    worker.replaceAll(originalRevision, revision),
  );
}
