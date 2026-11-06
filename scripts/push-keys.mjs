import { readFile, writeFile } from 'node:fs/promises';
import webpush from 'web-push';

const path = new URL('../.env', import.meta.url);
let text;
try {
  text = await readFile(path, 'utf8');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  text = await readFile(new URL('../.env.example', import.meta.url), 'utf8');
}
if (/^VAPID_(PUBLIC|PRIVATE)_KEY=.+$/m.test(text))
  throw new Error(
    'VAPID keys already exist. Keep them stable; refusing to overwrite.',
  );
const pair = webpush.generateVAPIDKeys();
text = text.replace(/^VAPID_(PUBLIC|PRIVATE)_KEY=.*\r?\n?/gm, '');
await writeFile(
  path,
  `${text.trimEnd()}\nVAPID_PUBLIC_KEY=${pair.publicKey}\nVAPID_PRIVATE_KEY=${pair.privateKey}\n`,
  { mode: 0o600 },
);
console.log(
  'VAPID keys saved to the ignored .env file. Restart the API and notification worker. Keys were not printed.',
);
