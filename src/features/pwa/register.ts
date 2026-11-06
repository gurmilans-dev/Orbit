import { registerSW } from 'virtual:pwa-register';
import { installationEvents, setPwaState } from './pwa-state';

installationEvents();
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onOfflineReady: () => setPwaState({ ready: true, error: false }),
    onNeedRefresh: () => setPwaState({ update: true }),
    onRegisterError: () => setPwaState({ error: true }),
    onRegisteredSW: (_url, registration) => {
      if (registration?.active) setPwaState({ ready: true });
      if (registration?.waiting) setPwaState({ update: true });
      // Check in the foreground. Never send SKIP_WAITING or reload any active client.
      const check = () => {
        if (document.visibilityState === 'visible')
          void registration?.update().catch(() => {});
      };
      window.addEventListener('online', check);
      document.addEventListener('visibilitychange', check);
    },
  });
}
