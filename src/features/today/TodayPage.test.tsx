import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { StorageContext } from '../../app/providers/storage-context';
import { TodayPage } from './TodayPage';
import { MemoryRouter } from 'react-router';
import { createTask } from '../../db/repositories/tasks';
import { PersistenceError } from '../../db/storage-errors';
import { localDay } from '../../lib/dates';
import { taskSchema } from '../../types/domain';

vi.mock('../../db/repositories/daily-plans', () => ({
  readPlanningData: vi.fn().mockResolvedValue({ tasks: [], plans: [] }),
}));
vi.mock('../../db/repositories/calendar-events', () => ({
  readCalendarEvents: vi.fn().mockResolvedValue([]),
}));
vi.mock('../../db/repositories/habits', () => ({
  readHabitData: vi.fn().mockResolvedValue({ habits: [], completions: [] }),
}));
vi.mock('../../db/repositories/tasks', () => ({ createTask: vi.fn() }));

const savedTask = taskSchema.parse({
  id: crypto.randomUUID(),
  title: 'Synthetic dialog task',
  status: 'open',
  priority: 'none',
  createdAt: '2026-10-19T10:00:00.000Z',
  updatedAt: '2026-10-19T10:00:00.000Z',
});

beforeEach(() => {
  vi.mocked(createTask).mockReset();
});

function renderToday() {
  render(
    <MemoryRouter>
      <StorageContext value={{ state: { status: 'ready' }, retry: vi.fn() }}>
        <TodayPage />
      </StorageContext>
    </MemoryRouter>,
  );
}

async function openAddTask(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Add task' }));
  return screen.getByRole('dialog', { name: 'Add task' });
}

it('offers useful empty states and a task dialog without inventing records', async () => {
  renderToday();
  expect(
    await screen.findByRole('heading', { name: 'Tasks' }),
  ).toBeInTheDocument();
  expect(
    await screen.findByText(
      'Nothing planned for this day. Add a task or browse All tasks.',
    ),
  ).toBeInTheDocument();
  expect(screen.queryByText('Top 3')).not.toBeInTheDocument();
  expect(screen.getByRole('searchbox')).toBeInTheDocument();
});

it('adds a task for the displayed day from the dialog and confirms only after saving', async () => {
  vi.mocked(createTask).mockResolvedValue(savedTask);
  const user = userEvent.setup();
  renderToday();
  const dialog = await openAddTask(user);
  const title = within(dialog).getByRole('textbox', { name: 'Title' });
  expect(title).toHaveFocus();
  expect(within(dialog).getByLabelText('Scheduled date')).toHaveValue(
    localDay(),
  );
  await user.type(title, 'Synthetic dialog task{Enter}');
  expect(createTask).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({
      title: 'Synthetic dialog task',
      scheduledDate: localDay(),
    }),
  );
  expect(await screen.findByText('Task added.')).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('rejects whitespace and retains a valid draft when saving fails', async () => {
  const user = userEvent.setup();
  renderToday();
  const dialog = await openAddTask(user);
  const title = within(dialog).getByRole('textbox', { name: 'Title' });
  await user.type(title, '   ');
  await user.click(within(dialog).getByRole('button', { name: 'Add task' }));
  expect(within(dialog).getByRole('alert')).toHaveTextContent('Enter a title');
  expect(createTask).not.toHaveBeenCalled();
  vi.mocked(createTask).mockRejectedValueOnce(
    new PersistenceError('Synthetic save failure', new Error('Quota')),
  );
  await user.clear(title);
  await user.type(title, 'Keep this synthetic draft');
  await user.click(within(dialog).getByRole('button', { name: 'Add task' }));
  expect(await within(dialog).findByRole('alert')).toHaveTextContent(
    'Synthetic save failure',
  );
  expect(title).toHaveValue('Keep this synthetic draft');
  expect(screen.queryByText('Task added.')).not.toBeInTheDocument();
});

it('guards a pending request against repeated submission', async () => {
  let finish: (() => void) | undefined;
  vi.mocked(createTask).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = () => resolve(savedTask);
      }),
  );
  const user = userEvent.setup();
  renderToday();
  const dialog = await openAddTask(user);
  await user.type(
    within(dialog).getByRole('textbox', { name: 'Title' }),
    'Synthetic request',
  );
  await user.click(within(dialog).getByRole('button', { name: 'Add task' }));
  expect(
    within(dialog).getByRole('button', { name: 'Saving…' }),
  ).toBeDisabled();
  expect(createTask).toHaveBeenCalledOnce();
  finish?.();
  expect(await screen.findByText('Task added.')).toBeInTheDocument();
});
