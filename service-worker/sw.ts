/// <reference lib="webworker" />
import '../src/lib/zod-runtime';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import {
  receivePush,
  canOpenNotification,
} from '../src/notifications/push-handler';
declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: { url: string; revision: string | null }[];
};
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('index.html'), {
    denylist: [/^\/api\//],
  }),
);
// No skipWaiting, clientsClaim, API caches, polling or background timers.
self.addEventListener('push', (event) => {
  let payload: unknown;
  try {
    payload = event.data?.json();
  } catch {
    return;
  }
  event.waitUntil(
    receivePush(payload, async (data, text) => {
      await self.registration.showNotification(text.title, {
        body: text.body,
        tag: `orbit-${data.deliveryId}`,
        icon: 'icons/orbit-192.png',
        badge: 'icons/orbit-192.png',
        data,
      });
    }).then(() => undefined),
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const payload = await canOpenNotification(event.notification.data);
      const path = payload
        ? payload.eventId
          ? `#/planner?event=${encodeURIComponent(payload.eventId)}&account=${encodeURIComponent(payload.accountId)}`
          : '#/settings'
        : '#/today';
      const destination = new URL(path, self.registration.scope).href;
      const windows = await self.clients.matchAll({ type: 'window' });
      const window = windows.find((client) => client.url === destination);
      if (window) await window.focus();
      else await self.clients.openWindow(destination); // Preserve drafts in already-open windows.
    })(),
  );
});
