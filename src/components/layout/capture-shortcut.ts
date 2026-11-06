/**
 * “N” opens capture from anywhere, but never while the person is typing,
 * using a modifier shortcut, or working inside another dialog.
 */
export function isCaptureShortcut(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.repeat || event.isComposing) return false;
  if (event.key !== 'n' && event.key !== 'N') return false;
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  const target = event.target;
  if (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest('input, textarea, select, [contenteditable="true"]'))
  )
    return false;
  return !document.querySelector('dialog[open]');
}
