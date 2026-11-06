import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { captureInboxItem } from '../../db/repositories/inbox';
import { CaptureDialog } from '../../features/inbox/CaptureDialog';
import { isCaptureShortcut } from './capture-shortcut';

vi.mock('../../db/repositories/inbox', () => ({
  captureInboxItem: vi.fn(),
  readInboxSummary: vi.fn(),
}));

function key(init: KeyboardEventInit, target: EventTarget = document.body) {
  const event = new KeyboardEvent('keydown', { bubbles: true, ...init });
  Object.defineProperty(event, 'target', { value: target });
  return event;
}

it('opens capture with N only outside text entry, modifiers and other dialogs', () => {
  expect(isCaptureShortcut(key({ key: 'n' }))).toBe(true);
  expect(isCaptureShortcut(key({ key: 'N' }))).toBe(true);
  expect(isCaptureShortcut(key({ key: 'n', ctrlKey: true }))).toBe(false);
  expect(isCaptureShortcut(key({ key: 'm' }))).toBe(false);
  const input = document.createElement('input');
  document.body.append(input);
  expect(isCaptureShortcut(key({ key: 'n' }, input))).toBe(false);
  const dialog = document.createElement('dialog');
  dialog.setAttribute('open', '');
  document.body.append(dialog);
  expect(isCaptureShortcut(key({ key: 'n' }))).toBe(false);
  input.remove();
  dialog.remove();
});

it('asks before discarding an unsaved capture and saves through the Inbox repository', async () => {
  vi.mocked(captureInboxItem).mockResolvedValue();
  const onClose = vi.fn();
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <CaptureDialog onClose={onClose} />
    </MemoryRouter>,
  );
  const field = screen.getByRole('textbox', { name: 'Capture a thought' });
  await waitFor(() => expect(field).toHaveFocus());
  await user.type(field, 'Synthetic passing thought');
  await user.click(screen.getByRole('button', { name: 'Close dialog' }));
  expect(onClose).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Keep writing' }));
  expect(field).toHaveValue('Synthetic passing thought');
  await user.click(screen.getByRole('button', { name: 'Add to Inbox' }));
  expect(captureInboxItem).toHaveBeenCalledWith(
    expect.anything(),
    'Synthetic passing thought',
  );
  expect(await screen.findByText('Added to Inbox.')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Close dialog' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});
