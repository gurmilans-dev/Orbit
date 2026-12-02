import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { checkContainerAudit } from '../../scripts/check-container-audit.mjs';

const exceptions = JSON.parse(
  await readFile(
    new URL('../../security/container-exceptions.json', import.meta.url),
    'utf8',
  ),
);
const now = new Date('2026-11-06T12:00:00Z');
const report = () => ({
  descriptor: { db: { status: { valid: true, built: now.toISOString() } } },
  matches: [
    {
      artifact: {
        name: 'openssl',
        version: '1:3.5.9-1.0.1.el9_9',
        type: 'rpm',
      },
      vulnerability: {
        id: 'ELSA-2026-500448',
        severity: 'High',
        namespace: exceptions.namespace,
        fix: { state: 'fixed', versions: ['10:3.5.8-2.0.1.el9_8_fips'] },
      },
    },
  ],
});
test('only the reviewed FIPS mismatch is accepted, with raw counts retained', () => {
  assert.deepEqual(checkContainerAudit(report(), exceptions, now), {
    counts: { High: 1 },
    reviewedFalsePositives: 1,
    blocking: [],
  });
});
test('new advisories, package versions, namespaces, types and fix ranges block', () => {
  for (const change of [
    (r) => {
      r.matches[0].vulnerability.id = 'NEW-ADVISORY';
    },
    (r) => {
      r.matches[0].artifact.version = '1:3.5.1-1.el9';
    },
    (r) => {
      r.matches[0].artifact.type = 'python';
    },
    (r) => {
      r.matches[0].vulnerability.namespace = 'nvd:cpe';
    },
    (r) => {
      r.matches[0].vulnerability.fix.versions.push('new-fix');
    },
  ]) {
    const value = report();
    change(value);
    assert.equal(
      checkContainerAudit(value, exceptions, now).blocking.length,
      1,
    );
  }
});
test('expired exceptions and stale or invalid databases fail closed', () => {
  assert.throws(
    () =>
      checkContainerAudit(
        report(),
        { ...exceptions, expires: '2026-11-06' },
        now,
      ),
    /expired/,
  );
  const stale = report();
  stale.descriptor.db.status.built = '2026-10-01';
  assert.throws(() => checkContainerAudit(stale, exceptions, now), /Refresh/);
  const invalid = report();
  invalid.descriptor.db.status.valid = false;
  assert.throws(
    () => checkContainerAudit(invalid, exceptions, now),
    /valid database/,
  );
  assert.throws(() => checkContainerAudit({}, exceptions, now), /complete/);
});
