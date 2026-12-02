import {
  readStartPage,
  type StartPage,
} from './providers/navigation-preferences';

/** Resolve launch URLs once, without turning ordinary Today navigation into a redirect. */
export function resolveInitialEntry(
  href: string,
  standalone: boolean,
  page: StartPage,
): string {
  const url = new URL(href);
  const launch = url.searchParams.get('launch') === 'pwa';
  const otherParameters = [...url.searchParams.keys()].some(
    (key) => key !== 'launch',
  );
  const plainEntry = ['', '#/', '#/today', '#/planner'].includes(url.hash);
  const legacyEntry = standalone && !url.search && url.hash === '#/today';
  if ((launch && !otherParameters && plainEntry) || legacyEntry)
    url.hash = `/${page}`;
  if (launch) url.searchParams.delete('launch');
  return url.href;
}

export function applyInitialEntry() {
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true);
  const destination = resolveInitialEntry(
    window.location.href,
    standalone,
    readStartPage(),
  );
  if (destination !== window.location.href)
    window.history.replaceState(window.history.state, '', destination);
}
