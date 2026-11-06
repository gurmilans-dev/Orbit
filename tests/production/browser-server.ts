import { fixture } from '../../server/tests/helpers';
import { createApp } from '../../server/app';
import { createPool } from '../../server/database';

// Actual production headers/static serving, with an isolated test database.
// Guest UI verification needs no secure cookie or real HTTPS/SMTP/push provider.
const f = await fixture();
const app = await createApp(
  {
    ...f.env,
    NODE_ENV: 'production',
    APP_ORIGIN: 'https://orbit.example.test',
  },
  createPool(f.env),
);
await app.listen({ host: '127.0.0.1', port: 4181 });
let closing = false;
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, () => {
    if (closing) return;
    closing = true;
    void app
      .close()
      .finally(() => f.close())
      .finally(() => process.exit(0));
  });
