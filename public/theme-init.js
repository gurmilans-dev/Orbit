// Apply the preference before first paint; storage restrictions must not block loading.
let preference;
try {
  preference = localStorage.getItem('orbit.theme');
} catch {
  /* Use device preference. */
}
const dark =
  preference === 'dark' ||
  (preference !== 'light' &&
    matchMedia('(prefers-color-scheme: dark)').matches);
document.documentElement.dataset.theme = dark ? 'dark' : 'light';
document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
