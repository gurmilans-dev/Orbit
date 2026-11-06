import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TaskRow } from './TaskRow';
import { TaskEditor } from './TaskEditor';
import { TaskEditorScope } from './TaskEditorScope';
import {
  setTaskCompleted,
  setTaskFavorite,
  updateTask,
} from '../../db/repositories/tasks';
import { PersistenceError } from '../../db/storage-errors';
import { taskSchema } from '../../types/domain';

vi.mock('../../db/repositories/tasks', () => ({
  createTask: vi.fn(),
  setTaskCompleted: vi.fn(),
  setTaskFavorite: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
}));
vi.mock('../../db/repositories/daily-plans', () => ({
  setDailyPriority: vi.fn(),
}));
const task = taskSchema.parse({
  id: crypto.randomUUID(),
  title: 'Synthetic component task',
  status: 'open',
  priority: 'none',
  scheduledDate: '2026-10-19',
  createdAt: '2026-10-19T10:00:00.000Z',
  updatedAt: '2026-10-19T10:00:00.000Z',
});
beforeEach(() => {
  vi.clearAllMocks();
});

describe('task forms and failure feedback', () => {
  it('keeps a checkbox uncompleted and announces a failed completion write', async () => {
    vi.mocked(setTaskCompleted).mockRejectedValueOnce(
      new PersistenceError('Synthetic status failure', new Error('Quota')),
    );
    const user = userEvent.setup();
    render(
      <TaskEditorScope>
        <ul>
          <TaskRow task={task} today="2026-10-19" onDeleted={vi.fn()} />
        </ul>
      </TaskEditorScope>,
    );
    const checkbox = screen.getByRole('checkbox', {
      name: `Complete ${task.title}`,
    });
    await user.click(checkbox);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Synthetic status failure',
    );
    expect(checkbox).not.toBeChecked();
  });
  it('offers an unlimited favourite toggle with a clear accessible name', async () => {
    const user = userEvent.setup();
    render(
      <TaskEditorScope>
        <ul>
          <TaskRow task={task} today="2026-10-19" onDeleted={vi.fn()} />
        </ul>
      </TaskEditorScope>,
    );
    const button = screen.getByRole('button', {
      name: `Add ${task.title} to favourites`,
    });
    expect(button).toBeEnabled();
    await user.click(button);
    expect(setTaskFavorite).toHaveBeenCalledWith(
      expect.anything(),
      task.id,
      true,
    );
  });
  it('validates an edit and asks before discarding unsaved changes', async () => {
    const user = userEvent.setup();
    const save = vi.fn();
    const close = vi.fn();
    render(
      <TaskEditor
        title="Edit task"
        initial={task}
        onSubmit={save}
        onClose={close}
      />,
    );
    await user.clear(screen.getByRole('textbox', { name: 'Title' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a title');
    expect(save).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Discard unsaved changes?')).toBeInTheDocument();
    expect(close).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('');
  });
  it('keeps an edit after its row disappears and preserves the draft when its source cannot be saved', async () => {
    const user = userEvent.setup();
    const view = render(
      <TaskEditorScope>
        <ul>
          <TaskRow task={task} today="2026-10-19" onDeleted={vi.fn()} />
        </ul>
      </TaskEditorScope>,
    );
    await user.click(screen.getByLabelText(`Actions for ${task.title}`));
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const title = screen.getByRole('textbox', { name: 'Title' });
    await user.clear(title);
    await user.type(title, 'Synthetic retained edit');
    view.rerender(
      <TaskEditorScope>
        <p>The row moved or could not reload.</p>
      </TaskEditorScope>,
    );
    expect(title).toHaveValue('Synthetic retained edit');
    vi.mocked(updateTask).mockRejectedValueOnce(
      new PersistenceError(
        'Synthetic source unavailable',
        new Error('Missing source'),
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Synthetic source unavailable',
    );
    expect(title).toHaveValue('Synthetic retained edit');
    vi.mocked(updateTask).mockResolvedValueOnce(undefined);
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(updateTask).toHaveBeenLastCalledWith(expect.anything(), task.id, {
      title: 'Synthetic retained edit',
    });
    expect(
      screen.queryByRole('dialog', { name: 'Edit task' }),
    ).not.toBeInTheDocument();
  });
});
