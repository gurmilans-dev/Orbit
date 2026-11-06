import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { HabitEditor } from './HabitEditor';
import { HabitRow } from './HabitRow';
import { HabitHistory } from './HabitHistory';
import { HabitsPage } from './HabitsPage';
import { habitSchema } from '../../types/domain';
import {
  setHabitArchived,
  setHabitCompleted,
} from '../../db/repositories/habits';
import { PersistenceError } from '../../db/storage-errors';
import { StorageContext } from '../../app/providers/storage-context';

vi.mock('../../db/repositories/habits', () => ({
  createHabit: vi.fn(),
  updateHabit: vi.fn(),
  deleteHabit: vi.fn(),
  setHabitArchived: vi.fn(),
  setHabitCompleted: vi.fn(),
  readHabitData: vi.fn().mockResolvedValue({ habits: [], completions: [] }),
}));
const habit = habitSchema.parse({
  id: crypto.randomUUID(),
  title: 'Synthetic component ritual',
  schedule: { kind: 'daily' },
  status: 'active',
  createdAt: '2026-10-19T10:00:00.000Z',
  updatedAt: '2026-10-19T10:00:00.000Z',
});
beforeEach(() => vi.clearAllMocks());

it('validates whitespace and retains the habit draft after a persistence failure', async () => {
  const user = userEvent.setup();
  const save = vi
    .fn()
    .mockRejectedValue(
      new PersistenceError('Synthetic habit save failure', new Error('Quota')),
    );
  render(<HabitEditor onSubmit={save} onClose={vi.fn()} />);
  await user.type(screen.getByLabelText('Title', { exact: true }), '  ');
  await user.click(screen.getByRole('button', { name: 'Create habit' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a title');
  expect(save).not.toHaveBeenCalled();
  await user.clear(screen.getByLabelText('Title', { exact: true }));
  await user.type(
    screen.getByLabelText('Title', { exact: true }),
    'Keep this synthetic draft',
  );
  await user.click(screen.getByRole('button', { name: 'Create habit' }));
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Synthetic habit save failure',
  );
  expect(screen.getByLabelText('Title', { exact: true })).toHaveValue(
    'Keep this synthetic draft',
  );
});

it('reveals and validates weekdays and submits explicit ISO selections', async () => {
  const user = userEvent.setup();
  const save = vi.fn().mockResolvedValue(undefined);
  render(<HabitEditor onSubmit={save} onClose={vi.fn()} />);
  await user.type(
    screen.getByLabelText('Title', { exact: true }),
    'Synthetic weekday ritual',
  );
  await user.selectOptions(
    screen.getByLabelText('Frequency'),
    'specific_weekdays',
  );
  await user.click(screen.getByRole('button', { name: 'Create habit' }));
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Choose at least one weekday',
  );
  await user.click(screen.getByRole('checkbox', { name: 'Wednesday' }));
  await user.click(screen.getByRole('checkbox', { name: 'Monday' }));
  await user.click(screen.getByRole('button', { name: 'Create habit' }));
  expect(save).toHaveBeenCalledWith({
    title: 'Synthetic weekday ritual',
    description: undefined,
    schedule: { kind: 'specific_weekdays', days: [1, 3] },
  });
});

it('validates weekly targets in an edit and protects unsaved changes on cancellation', async () => {
  const user = userEvent.setup();
  const save = vi.fn();
  const close = vi.fn();
  render(<HabitEditor initial={habit} onSubmit={save} onClose={close} />);
  await user.selectOptions(screen.getByLabelText('Frequency'), 'weekly_target');
  await user.clear(screen.getByRole('spinbutton', { name: 'Days per week' }));
  await user.type(
    screen.getByRole('spinbutton', { name: 'Days per week' }),
    '8',
  );
  await user.click(screen.getByRole('button', { name: 'Save changes' }));
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Choose a target from 1 to 7',
  );
  expect(save).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByText('Discard unsaved changes?')).toBeInTheDocument();
  expect(close).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Keep editing' }));
  expect(screen.getByRole('spinbutton', { name: 'Days per week' })).toHaveValue(
    8,
  );
});

it('prevents duplicate submissions and dismissal while a create is pending', async () => {
  let finish: (() => void) | undefined;
  const save = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const user = userEvent.setup();
  const close = vi.fn();
  render(<HabitEditor onSubmit={save} onClose={close} />);
  await user.type(
    screen.getByLabelText('Title', { exact: true }),
    'Synthetic pending ritual',
  );
  await user.click(screen.getByRole('button', { name: 'Create habit' }));
  expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  expect(save).toHaveBeenCalledOnce();
  finish?.();
  await vi.waitFor(() => expect(close).toHaveBeenCalledOnce());
});

it('keeps failed completion unchecked and exposes archive as the ordinary stop action', async () => {
  vi.mocked(setHabitCompleted).mockRejectedValueOnce(
    new PersistenceError('Synthetic completion failure', new Error('Quota')),
  );
  const user = userEvent.setup();
  const feedback = vi.fn();
  render(
    <ul>
      <HabitRow
        habit={habit}
        completions={[]}
        date="2026-10-19"
        today="2026-10-19"
        manage
        onFeedback={feedback}
      />
    </ul>,
  );
  const checkbox = screen.getByRole('checkbox', {
    name: 'Complete Synthetic component ritual for 19 Oct 2026',
  });
  await user.click(checkbox);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Synthetic completion failure',
  );
  expect(checkbox).not.toBeChecked();
  await user.click(screen.getByLabelText(`Actions for ${habit.title}`));
  expect(
    screen.queryByRole('button', { name: 'Delete permanently' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Archive' }));
  expect(setHabitArchived).toHaveBeenCalledWith(
    expect.anything(),
    habit.id,
    true,
  );
  expect(feedback).toHaveBeenCalledWith(
    'Habit archived. Its history is in Archived.',
  );
});

it('shows actual recent records, current schedule context and read-only archived history', () => {
  const archived = {
    ...habit,
    status: 'archived' as const,
    archivedAt: habit.updatedAt,
    schedule: { kind: 'specific_weekdays' as const, days: [1 as const] },
  };
  render(
    <HabitHistory
      habit={archived}
      today="2026-10-19"
      completions={[
        {
          id: crypto.randomUUID(),
          habitId: habit.id,
          date: '2026-10-18',
          completedAt: habit.updatedAt,
        },
      ]}
      onClose={vi.fn()}
    />,
  );
  const row = screen.getByText('Sun, 18 Oct 2026').closest('li');
  if (!row) throw new Error('Missing history row');
  expect(
    within(row).getByText('Completed · Not scheduled'),
  ).toBeInTheDocument();
  expect(within(row).getByRole('checkbox')).toBeChecked();
  expect(within(row).getByRole('checkbox')).toBeDisabled();
  expect(screen.getAllByRole('checkbox')).toHaveLength(14);
  expect(
    screen.queryByRole('checkbox', { name: /20 Oct 2026/ }),
  ).not.toBeInTheDocument();
});

it('offers an empty state and working creation entry without invented habits', async () => {
  render(
    <StorageContext value={{ state: { status: 'ready' }, retry: vi.fn() }}>
      <HabitsPage />
    </StorageContext>,
  );
  expect(
    await screen.findByText(
      'No habits yet. Create a habit to add a routine to your day.',
    ),
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Create habit' })).toBeEnabled();
});
