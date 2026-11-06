import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { config } from '../config';
import { createAccountMailSender } from '../mail';

void test('production SMTP refuses a plaintext relay before authentication or account-token delivery', async () => {
  const commands: string[] = [];
  const server = createServer((socket) => {
    socket.write('220 synthetic.example.test ESMTP\r\n');
    let pending = '';
    socket.on('data', (chunk) => {
      pending += chunk.toString();
      let end;
      while ((end = pending.indexOf('\r\n')) >= 0) {
        const line = pending.slice(0, end);
        pending = pending.slice(end + 2);
        const verb = line.split(' ')[0] ?? '';
        commands.push(verb);
        if (verb === 'EHLO')
          socket.write('250-synthetic\r\n250 AUTH PLAIN\r\n');
        else if (verb === 'STARTTLS') socket.end('454 TLS unavailable\r\n');
        else socket.end('500 Unexpected plaintext command\r\n');
      }
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const send = createAccountMailSender({
      ...config(),
      NODE_ENV: 'production',
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: address.port,
      SMTP_SECURE: 'false',
      SMTP_USER: 'synthetic-user',
      SMTP_PASSWORD: 'Synthetic transport password',
    });
    await assert.rejects(
      send({
        from: 'orbit@example.test',
        to: 'recipient@example.test',
        subject: 'Synthetic verification',
        text: 'Synthetic account token',
      }),
    );
    assert.ok(commands.includes('STARTTLS'));
    assert.ok(
      !commands.some((verb) => ['AUTH', 'MAIL', 'RCPT', 'DATA'].includes(verb)),
    );
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
