type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};
export interface PwaState {
  ready: boolean;
  update: boolean;
  installed: boolean;
  prompt: InstallPrompt | null;
  error: boolean;
}
let state: PwaState = {
  ready: false,
  update: false,
  installed: false,
  prompt: null,
  error: false,
};
const listeners = new Set<() => void>();
export const subscribePwa = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const pwaSnapshot = () => state;
export function setPwaState(patch: Partial<PwaState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
export function installationEvents() {
  window.addEventListener('beforeinstallprompt', (event: Event) => {
    if ('prompt' in event && 'userChoice' in event) {
      event.preventDefault();
      setPwaState({ prompt: event as InstallPrompt });
    }
  });
  window.addEventListener('appinstalled', () =>
    setPwaState({ installed: true, prompt: null }),
  );
  const standalone = matchMedia('(display-mode: standalone)');
  const updateInstalled = () =>
    setPwaState({
      installed:
        standalone.matches ||
        ('standalone' in navigator && navigator.standalone === true),
    });
  standalone.addEventListener('change', updateInstalled);
  updateInstalled();
}
