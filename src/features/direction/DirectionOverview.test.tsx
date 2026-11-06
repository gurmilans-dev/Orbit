import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { StorageContext } from '../../app/providers/storage-context';
import { readWorkData } from '../../db/repositories/direction';
import { createGoal } from '../../db/repositories/goals';
import { PersistenceError } from '../../db/storage-errors';
import { GoalsPage, ProjectsPage } from './DirectionOverview';

vi.mock('../../db/repositories/direction', () => ({ readWorkData: vi.fn() }));
vi.mock('../../db/repositories/goals', () => ({ createGoal: vi.fn() }));
const empty = { goals: [], projects: [], tasks: [] };
function mount(kind: 'goal' | 'project') {
  return render(
    <MemoryRouter>
      <StorageContext value={{ state: { status: 'ready' }, retry: vi.fn() }}>
        {kind === 'goal' ? <GoalsPage /> : <ProjectsPage />}
      </StorageContext>
    </MemoryRouter>,
  );
}

it('distinguishes a failed query from empty direction and can retry without inventing records', async () => {
  let rejectRead: (cause: unknown) => void = () => {
    throw new Error('Query not started');
  };
  const pending = new Promise<never>((_resolve, reject) => {
    rejectRead = reject;
  });
  vi.mocked(readWorkData).mockReturnValueOnce(pending).mockResolvedValue(empty);
  mount('project');
  expect(screen.getByRole('status')).toHaveTextContent(
    'Loading goals and projects',
  );
  expect(screen.getByRole('button', { name: 'Create project' })).toBeDisabled();
  await waitFor(() => expect(readWorkData).toHaveBeenCalled());
  rejectRead(
    new PersistenceError(
      'Synthetic direction read failure. Retry.',
      new Error('Synthetic cause'),
    ),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Synthetic direction read failure',
  );
  expect(
    screen.queryByText('No active projects yet.', { exact: false }),
  ).not.toBeInTheDocument();
  await userEvent.click(
    screen.getByRole('button', { name: 'Try loading again' }),
  );
  expect(
    await screen.findByText('No active projects yet.', { exact: false }),
  ).toBeInTheDocument();
});

it('keeps a failed goal draft and exposes a focused, useful error without success feedback', async () => {
  vi.mocked(readWorkData).mockResolvedValue(empty);
  vi.mocked(createGoal).mockRejectedValue(
    new PersistenceError(
      'Synthetic goal save failed. Keep your draft.',
      new Error('Synthetic quota'),
    ),
  );
  mount('goal');
  await screen.findByText('No active goals yet.', { exact: false });
  await userEvent.click(screen.getByRole('button', { name: 'Create goal' }));
  await userEvent.type(
    screen.getByLabelText('Title', { exact: true }),
    'Synthetic retained intention',
  );
  await userEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Create goal',
    }),
  );
  const error = await screen.findByRole('alert');
  expect(error).toHaveTextContent('Keep your draft');
  expect(error).toHaveFocus();
  expect(screen.getByLabelText('Title', { exact: true })).toHaveValue(
    'Synthetic retained intention',
  );
  expect(
    screen.queryByText('Goal created.', { exact: true }),
  ).not.toBeInTheDocument();
});
