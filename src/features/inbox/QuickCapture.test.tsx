import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { QuickCapture } from './QuickCapture';
import { captureInboxItem } from '../../db/repositories/inbox';
import { PersistenceError } from '../../db/storage-errors';

vi.mock('../../db/repositories/inbox', () => ({ captureInboxItem: vi.fn() }));
it('retains capture text and exposes saving errors without claiming success', async () => {
  vi.mocked(captureInboxItem).mockRejectedValueOnce(
    new PersistenceError('Synthetic capture failure', new Error('Quota')),
  );
  const user = userEvent.setup();
  render(<QuickCapture />);
  const input = screen.getByRole('textbox', { name: 'Capture a thought' });
  await user.type(input, 'Synthetic retained thought');
  await user.keyboard('{Control>}{Enter}{/Control}');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Synthetic capture failure',
  );
  expect(input).toHaveValue('Synthetic retained thought');
  expect(screen.queryByText('Added to Inbox.')).not.toBeInTheDocument();
});
