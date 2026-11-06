import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ZodError } from 'zod';
import { config } from '../config';

void test('production rejects empty/development passwords and non-origin app URLs', () => {
  const previous = { ...process.env };
  try {
    process.env.NODE_ENV = 'production';
    process.env.APP_ORIGIN = 'https://orbit.example.test';
    for (const password of ['', '  ', 'orbit-local-only', 'orbit-local-root']) {
      process.env.MYSQL_PASSWORD = password;
      assert.throws(config);
    }
    process.env.MYSQL_PASSWORD = 'Synthetic isolated database password';
    assert.equal(config().APP_ORIGIN, 'https://orbit.example.test');
    process.env.APP_ORIGIN = 'not a URL';
    assert.throws(config, ZodError);
    for (const origin of [
      'http://orbit.example.test',
      'https://user:password@orbit.example.test',
      'https://orbit.example.test/path',
      'https://orbit.example.test/',
      'https://orbit.example.test?query=1',
      'https://orbit.example.test#fragment',
      'file:///tmp/orbit',
    ]) {
      process.env.APP_ORIGIN = origin;
      assert.throws(config);
    }
    process.env.NODE_ENV = 'development';
    process.env.APP_ORIGIN = 'http://127.0.0.1:5173';
    assert.equal(config().APP_ORIGIN, 'http://127.0.0.1:5173');
    for (const key of ['PORT', 'MYSQL_PORT', 'SMTP_PORT']) {
      const value = process.env[key];
      for (const invalid of ['0', '-1', '65536', 'NaN']) {
        process.env[key] = invalid;
        assert.throws(config);
      }
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    for (const key of [
      'ACCOUNT_REQUESTS_PER_MINUTE',
      'SYNC_MAX_REQUEST_BYTES',
      'SYNC_MAX_MUTATIONS',
      'ACCOUNT_MAX_RECORDS',
      'ACCOUNT_MAX_RECORD_KEYS',
      'ACCOUNT_MAX_DATA_BYTES',
      'ACCOUNT_MAX_SYNC_HISTORY_BYTES',
      'ACCOUNT_MAX_SYNC_HISTORY_ENTRIES',
      'ACCOUNT_MAX_CONFLICTS',
    ]) {
      const value = process.env[key];
      for (const invalid of ['0', '-1', '1.5', 'NaN', '9999999999999']) {
        process.env[key] = invalid;
        assert.throws(config);
      }
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  } finally {
    for (const key of Object.keys(process.env))
      if (!(key in previous)) delete process.env[key];
    Object.assign(process.env, previous);
  }
});
