import { config } from './config';
import { createApp } from './app';

const env = config();
const app = await createApp(env);
await app.listen({ port: env.PORT, host: env.HOST });
process.stdout.write(`Orbit API listening on ${env.HOST}:${env.PORT}\n`);
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, () => {
    void app.close().then(() => process.exit(0));
  });
