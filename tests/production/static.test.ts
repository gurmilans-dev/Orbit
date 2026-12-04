import { test } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { fixture, Device, user } from '../../server/tests/helpers';
import { createApp } from '../../server/app';
import { createPool } from '../../server/database';
import { createAccountMailSender } from '../../server/mail';

void test('production serves the built PWA and API from one origin with correct MIME/cache policy and secure cookies', async () => {
  const f = await fixture();
  const origin = 'https://orbit.example.test';
  const app = await createApp(
    { ...f.env, NODE_ENV: 'production', APP_ORIGIN: origin },
    createPool(f.env),
    undefined,
    // Keep the entire account flow on this API while sending only to local Mailpit.
    createAccountMailSender(f.env),
  );
  try {
    const index = await app.inject('/');
    assert.equal(index.statusCode, 200);
    assert.match(String(index.headers['content-type']), /text\/html/);
    assert.equal(index.headers['cache-control'], 'no-cache');
    assert.match(index.body, /manifest.webmanifest/);
    assert.match(index.body, /src="\.\/theme-init.js"/);
    assert.doesNotMatch(index.body, /<script>(?!<\/script>)/);
    const theme = await app.inject('/theme-init.js');
    assert.equal(theme.statusCode, 200);
    assert.match(String(theme.headers['content-type']), /javascript/);
    assert.match(theme.body, /orbit.theme/);
    assert.equal(index.headers['x-content-type-options'], 'nosniff');
    assert.equal(index.headers['referrer-policy'], 'no-referrer');
    assert.equal(index.headers['x-frame-options'], 'DENY');
    assert.match(
      String(index.headers['content-security-policy']),
      /script-src 'self'/,
    );
    assert.match(
      String(index.headers['content-security-policy']),
      /frame-ancestors 'none'/,
    );
    const worker = await app.inject('/sw.js');
    assert.equal(worker.statusCode, 200);
    assert.match(String(worker.headers['content-type']), /javascript/);
    assert.equal(worker.headers['cache-control'], 'no-cache');
    const manifest = await app.inject('/manifest.webmanifest');
    assert.equal(manifest.statusCode, 200);
    assert.equal(manifest.headers['cache-control'], 'no-cache');
    for (const icon of z
      .object({ icons: z.array(z.object({ src: z.string() })) })
      .parse(manifest.json()).icons) {
      const response = await app.inject(`/${icon.src}`);
      assert.equal(response.statusCode, 200);
      assert.equal(response.headers['content-type'], 'image/png');
    }
    const session = await app.inject('/api/v1/auth/session');
    assert.equal(session.headers['cache-control'], 'no-store');
    for (const path of ['/api/v1/auth/login', '/api/v1/notifications/test']) {
      const oversized = await app.inject({
        method: 'POST',
        url: path,
        headers: { origin, 'content-type': 'application/json' },
        payload: JSON.stringify({ padding: 'x'.repeat(17 * 1024) }),
      });
      const privateRoute = path.includes('/notifications/');
      assert.equal(oversized.statusCode, privateRoute ? 401 : 413);
      assert.deepEqual(oversized.json(), {
        code: privateRoute ? 'sign_in_required' : 'payload_too_large',
      });
    }
    // Bulk synchronization retains its larger limit; authentication is checked first.
    const sync = await app.inject({
      method: 'POST',
      url: '/api/v1/sync/push',
      headers: { origin, 'content-type': 'application/json' },
      payload: JSON.stringify({ padding: 'x'.repeat(17 * 1024) }),
    });
    assert.equal(sync.statusCode, 401);
    assert.deepEqual(sync.json(), { code: 'sign_in_required' });
    const missing = await app.inject('/api/v1/unknown');
    assert.equal(missing.statusCode, 404);
    assert.match(String(missing.headers['content-type']), /application\/json/);
    const traversal = await app.inject('/%2e%2e/server/config.ts');
    assert.ok(traversal.statusCode < 500);
    if (traversal.statusCode === 200) assert.equal(traversal.body, index.body);
    assert.ok(!traversal.body.includes('MYSQL_PASSWORD'));
    const account = await user(app, true, origin);
    const device = new Device(app, origin);
    const login = await device.response('auth/login', {
      email: account.email,
      password: 'Synthetic orbit passphrase!',
    });
    assert.equal(login.statusCode, 200);
    assert.match(String(login.headers['set-cookie']), /HttpOnly/);
    assert.match(String(login.headers['set-cookie']), /; Secure/);
    assert.match(String(login.headers['set-cookie']), /SameSite=Lax/i);
    await device.session();
    const privateOversized = await device.response('notifications/test', {
      padding: 'x'.repeat(17 * 1024),
    });
    assert.equal(privateOversized.statusCode, 413);
    assert.deepEqual(privateOversized.json(), { code: 'payload_too_large' });
    const bulk = await device.response('sync/push', {
      padding: 'x'.repeat(17 * 1024),
    });
    assert.equal(bulk.statusCode, 400);
  } finally {
    await app.close();
    await f.close();
  }
});
