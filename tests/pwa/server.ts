import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { fixture } from '../../server/tests/helpers';
import webpush from 'web-push';

const origin = 'http://127.0.0.1:4179';
// Test transport only: no request is sent to a real push service.
const vapid = webpush.generateVAPIDKeys();
const f = await fixture(origin, {
  ...vapid,
  sender: () => Promise.resolve(201),
});
let build = 'a';
const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};
const server = createServer((request, response) => {
  void (async () => {
    const path = new URL(request.url ?? '/', origin).pathname;
    if (path === '/__test/build' && request.method === 'POST') {
      const chunks: Buffer[] = [];
      for await (const chunk of request)
        chunks.push(Buffer.from(chunk as Uint8Array));
      const next = Buffer.concat(chunks).toString();
      if (next === 'a' || next === 'b') build = next;
      response.end(build);
      return;
    }
    if (path.startsWith('/api/')) {
      const chunks: Buffer[] = [];
      for await (const chunk of request)
        chunks.push(Buffer.from(chunk as Uint8Array));
      const result = await f.app.inject({
        method: request.method === 'POST' ? 'POST' : 'GET',
        url: request.url ?? '/',
        headers: request.headers,
        remoteAddress: request.headers['x-orbit-test-device']
          ? `127.0.0.${String(request.headers['x-orbit-test-device'])}`
          : '127.0.0.200',
        ...(chunks.length ? { payload: Buffer.concat(chunks) } : {}),
      });
      response.writeHead(result.statusCode, result.headers);
      response.end(result.rawPayload);
      return;
    }
    const directory = resolve(`test-results/pwa-builds/${build}`);
    const file = resolve(directory, `.${path === '/' ? '/index.html' : path}`);
    if (
      !file.startsWith(`${directory}\\`) &&
      !file.startsWith(`${directory}/`)
    ) {
      response.writeHead(403);
      response.end();
      return;
    }
    try {
      const content = await readFile(file);
      response.writeHead(200, {
        'Content-Type': types[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      response.end(content);
    } catch {
      response.writeHead(404);
      response.end('Not found');
    }
  })().catch(() => {
    if (!response.headersSent) response.writeHead(500);
    response.end('Test server error');
  });
});
server.listen(4179, '127.0.0.1');
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, () => {
    server.close();
    void f.close().finally(() => process.exit(0));
  });
