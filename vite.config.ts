import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFile } from 'node:fs/promises';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'orbit-license',
      apply: 'build',
      async generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'licenses/orbit-LICENSE.txt',
          source: await readFile(new URL('./LICENSE', import.meta.url)),
        });
      },
    },
    VitePWA({
      registerType: 'prompt',
      strategies: 'injectManifest',
      srcDir: 'service-worker',
      filename: 'sw.ts',
      injectRegister: null,
      includeAssets: ['orbit.svg', 'icons/*.png'],
      manifest: {
        id: './',
        name: 'Orbit — Personal Life OS',
        short_name: 'Orbit',
        description: 'A personal space for everyday life.',
        start_url: './?launch=pwa',
        scope: './',
        display: 'standalone',
        background_color: '#F2F2EE',
        theme_color: '#16171C',
        icons: [
          {
            src: 'icons/orbit-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/orbit-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/orbit-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,woff,woff2,svg,png,webmanifest}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
  server: { host: '127.0.0.1', proxy: { '/api': 'http://127.0.0.1:3001' } },
  preview: { host: '127.0.0.1' },
  build: {
    license: { fileName: 'licenses/dependencies.txt' },
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'event-time',
              test: /node_modules.*(?:@js-temporal|jsbi)/,
              priority: 20,
            },
            { name: 'vendor', test: /node_modules/, priority: 10 },
          ],
        },
      },
    },
  },
});
