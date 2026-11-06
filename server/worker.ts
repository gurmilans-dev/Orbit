import { config } from './config';
import { createPool } from './database';
import { processReminder } from './notification-worker';
import { pushSender } from './push-transport';
const env = config();
if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY)
  throw new Error(
    'Configure VAPID keys before starting the notification worker.',
  );
const pool = createPool(env);
const send = pushSender(env);
let stopping = false;
let wake: (() => void) | undefined;
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, () => {
    stopping = true;
    wake?.();
  });
while (!stopping) {
  try {
    // Bound each batch to allow shutdown and prevent starvation of other work.
    for (
      let n = 0;
      n < 100 && !stopping && (await processReminder(pool, send));
      n++
    ) {
      /* drain due work */
    }
  } catch {
    process.stderr.write('Notification worker unavailable; retrying.\n');
  }
  if (!stopping)
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 5000);
      wake = () => {
        clearTimeout(timer);
        resolve();
      };
    });
}
await pool.end();
