import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { StorageContext } from '../../app/providers/storage-context';
import { readWeeklyReviewData } from '../../db/repositories/weekly-reviews';
import { PersistenceError } from '../../db/storage-errors';
import { ReviewPage } from './ReviewPage';
import { ReflectionEditor } from './ReflectionEditor';

vi.mock('../../db/repositories/weekly-reviews', () => ({
  readWeeklyReviewData: vi.fn(),
}));
it('distinguishes a failed weekly query from an empty week and retries without inventing statistics', async () => {
  vi.mocked(readWeeklyReviewData)
    .mockRejectedValueOnce(
      new PersistenceError('Synthetic review read failed. Retry.', new Error()),
    )
    .mockResolvedValue({
      tasks: [],
      habits: [],
      completions: [],
      goals: [],
      projects: [],
      review: undefined,
    });
  render(
    <MemoryRouter>
      <StorageContext value={{ state: { status: 'ready' }, retry: vi.fn() }}>
        <ReviewPage />
      </StorageContext>
    </MemoryRouter>,
  );
  expect(screen.getByRole('status')).toHaveTextContent('Loading this week');
  expect(await screen.findByRole('alert')).toHaveTextContent('read failed');
  expect(
    screen.queryByRole('heading', { name: 'Completed tasks · 0' }),
  ).not.toBeInTheDocument();
  await userEvent.click(
    screen.getByRole('button', { name: 'Try loading again' }),
  );
  expect(
    await screen.findByRole('heading', { name: 'Completed tasks · 0' }),
  ).toBeInTheDocument();
});
it('allows incomplete reflections and prevents duplicate intent or dirty dismissal during a pending save', async () => {
  let finish: () => void = () => {
    throw new Error('Not started');
  };
  const pending = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const save = vi.fn(() => pending);
  const close = vi.fn();
  render(
    <ReflectionEditor week="2026-10-19" onSubmit={save} onClose={close} />,
  );
  await userEvent.type(
    screen.getByLabelText('What went well?', { exact: true }),
    'Synthetic small win',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByText('Discard unsaved changes?')).toBeInTheDocument();
  await userEvent.click(
    screen.getByRole('button', { name: 'Save reflection' }),
  );
  expect(save).toHaveBeenCalledWith({
    weekStartDate: '2026-10-19',
    wins: 'Synthetic small win',
    challenges: undefined,
    nextFocus: undefined,
  });
  for (const name of [
    'Keep editing',
    'Discard changes',
    'Cancel',
    'Close dialog',
  ])
    expect(screen.getByRole('button', { name })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Saving…' }));
  expect(save).toHaveBeenCalledTimes(1);
  expect(close).not.toHaveBeenCalled();
  await act(async () => {
    finish();
    await pending;
  });
  expect(close).toHaveBeenCalledTimes(1);
});
