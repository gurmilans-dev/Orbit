import sharp from 'sharp';
import { mkdir, readFile } from 'node:fs/promises';
const brand = await readFile(new URL('../public/orbit.svg', import.meta.url));
const folder = new URL('../public/icons/', import.meta.url);
await mkdir(folder, { recursive: true });
for (const [name, size] of [
  ['orbit-192.png', 192],
  ['orbit-512.png', 512],
  ['apple-touch-icon.png', 180],
]) {
  await sharp(brand)
    .resize(size, size)
    .png()
    .toFile(new URL(name, folder).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
}
const maskable = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#16171C"/><g transform="translate(64 64) scale(9.6)"><circle cx="20" cy="20" r="11" stroke="#FAFAF7" stroke-width="2" fill="none"/><circle cx="20" cy="20" r="4" fill="#FAFAF7"/><circle cx="27.8" cy="12.2" r="3.4" fill="#FF7A2E"/></g></svg>`,
);
await sharp(maskable)
  .resize(512, 512)
  .png()
  .toFile(
    new URL('orbit-maskable-512.png', folder).pathname.replace(
      /^\/([A-Za-z]:)/,
      '$1',
    ),
  );
