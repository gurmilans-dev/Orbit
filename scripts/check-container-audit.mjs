import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function checkContainerAudit(report, exceptions, now = new Date()) {
  if (!Array.isArray(report.matches) || !report.descriptor?.db?.status?.valid)
    throw new Error(
      'A complete Grype report with a valid database is required.',
    );
  const built = Date.parse(report.descriptor.db.status.built);
  if (!Number.isFinite(built) || now.getTime() - built > 7 * 86400000)
    throw new Error(
      'Refresh the vulnerability database (maximum age: seven days).',
    );
  const expires = Date.parse(exceptions.expires + 'T00:00:00Z');
  if (!Number.isFinite(expires) || now.getTime() >= expires)
    throw new Error(
      'Container exceptions expired; review current vendor evidence.',
    );
  const counts = {};
  const blocking = [];
  let reviewed = 0;
  for (const match of report.matches) {
    const vulnerability = match.vulnerability;
    const artifact = match.artifact;
    if (!vulnerability?.id || !artifact?.name || !vulnerability.severity)
      throw new Error('Incomplete vulnerability match.');
    counts[vulnerability.severity] = (counts[vulnerability.severity] ?? 0) + 1;
    if (
      !['High', 'Critical', 'Unknown', 'Negligible', 'Low', 'Medium'].includes(
        vulnerability.severity,
      )
    )
      throw new Error('Unexpected severity.');
    if (!['High', 'Critical', 'Unknown'].includes(vulnerability.severity))
      continue;
    const rule = exceptions.rules.find(
      (rule) =>
        rule.id === vulnerability.id &&
        rule.name === artifact.name &&
        rule.version === artifact.version &&
        artifact.type === 'rpm' &&
        vulnerability.namespace === exceptions.namespace &&
        vulnerability.fix?.state === 'fixed' &&
        vulnerability.fix.versions?.length === 1 &&
        vulnerability.fix.versions[0] === rule.fixed,
    );
    if (rule) reviewed++;
    else
      blocking.push({
        id: vulnerability.id,
        name: artifact.name,
        version: artifact.version,
        severity: vulnerability.severity,
      });
  }
  return { counts, reviewedFalsePositives: reviewed, blocking };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const exceptions = JSON.parse(
    await readFile(
      new URL('../security/container-exceptions.json', import.meta.url),
      'utf8',
    ),
  );
  for (const path of process.argv.slice(2)) {
    const result = checkContainerAudit(
      JSON.parse(await readFile(path, 'utf8')),
      exceptions,
    );
    console.log(JSON.stringify({ report: path, ...result }));
    if (result.blocking.length) process.exitCode = 1;
  }
  if (process.argv.length < 3)
    throw new Error('Provide at least one full Grype JSON report.');
}
