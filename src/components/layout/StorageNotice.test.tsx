import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { StorageContext } from '../../app/providers/storage-context';
import { StorageNotice } from './StorageNotice';

describe('storage recovery feedback', () => {
  it('exposes an actionable persistent alert without suggesting a database reset', async () => {
    const retry = vi.fn();
    render(
      <StorageContext
        value={{
          state: { status: 'error', message: 'Storage permission denied.' },
          retry,
        }}
      >
        <StorageNotice />
      </StorageContext>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Storage permission denied.',
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'has not cleared or replaced your data',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledOnce();
  });
  it('explains a blocked connection rather than offering duplicate open requests', () => {
    render(
      <StorageContext
        value={{
          state: { status: 'blocked', message: 'Close another tab.' },
          retry: vi.fn(),
        }}
      >
        <StorageNotice />
      </StorageContext>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Close another tab.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
  it('does not show a false error when storage is ready', () => {
    render(
      <StorageContext value={{ state: { status: 'ready' }, retry: vi.fn() }}>
        <StorageNotice />
      </StorageContext>,
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
