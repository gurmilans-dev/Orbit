import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { StorageContext } from '../../app/providers/storage-context';
import { readRewardData } from '../../db/repositories/rewards';
import { PersistenceError } from '../../db/storage-errors';
import { goalSchema } from '../../types/domain';
import { RewardsPage } from './RewardsPage';
import { RewardEditor } from './RewardEditor';

vi.mock('../../db/repositories/rewards', () => ({ readRewardData: vi.fn() }));
const empty = {
  goals: [],
  projects: [],
  habits: [],
  completions: [],
  rewards: [],
  redemptions: [],
};
it('shows a failed Rewards read with retry, never a misleading empty state', async () => {
  vi.mocked(readRewardData)
    .mockRejectedValueOnce(
      new PersistenceError(
        'Synthetic rewards read failed. Retry.',
        new Error(),
      ),
    )
    .mockResolvedValue(empty);
  render(
    <MemoryRouter>
      <StorageContext value={{ state: { status: 'ready' }, retry: vi.fn() }}>
        <RewardsPage />
      </StorageContext>
    </MemoryRouter>,
  );
  expect(screen.getByRole('status')).toHaveTextContent('Loading rewards');
  expect(await screen.findByRole('alert')).toHaveTextContent('read failed');
  expect(
    screen.queryByText('No active rewards.', { exact: false }),
  ).not.toBeInTheDocument();
  await userEvent.click(
    screen.getByRole('button', { name: 'Try loading again' }),
  );
  expect(
    await screen.findByText('No active rewards.', { exact: false }),
  ).toBeInTheDocument();
});
it('progressively discloses condition fields and keeps a focused error and draft after failure', async () => {
  const now = new Date().toISOString();
  const goal = goalSchema.parse({
    id: crypto.randomUUID(),
    title: 'Synthetic source',
    status: 'completed',
    createdAt: now,
    updatedAt: now,
  });
  const save = vi
    .fn()
    .mockRejectedValue(
      new PersistenceError(
        'Synthetic save failed. Keep your draft.',
        new Error(),
      ),
    );
  const close = vi.fn();
  render(
    <RewardEditor
      sources={{ ...empty, goals: [goal] }}
      onSubmit={save}
      onClose={close}
    />,
  );
  await userEvent.type(
    screen.getByLabelText('Title', { exact: true }),
    'Synthetic retained reward',
  );
  await userEvent.selectOptions(
    screen.getByLabelText('Condition type'),
    'goal_achieved',
  );
  expect(screen.queryByLabelText('Days per week')).not.toBeInTheDocument();
  await userEvent.selectOptions(
    screen.getByLabelText('Goal', { exact: true }),
    goal.id,
  );
  await userEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Create reward',
    }),
  );
  const error = await screen.findByRole('alert');
  expect(error).toHaveFocus();
  expect(screen.getByLabelText('Title', { exact: true })).toHaveValue(
    'Synthetic retained reward',
  );
  expect(screen.getByLabelText('Goal', { exact: true })).toHaveValue(goal.id);
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  expect(close).not.toHaveBeenCalled();
});
