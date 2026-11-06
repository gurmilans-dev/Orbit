import { expect, it } from 'vitest';
import { taskSchema, type Task } from '../../types/domain';
import { workspaceTasks } from './task-workspace';

const today = '2026-10-22';
function task(title: string, patch: Partial<Task> = {}): Task {
  return taskSchema.parse({
    id: crypto.randomUUID(),
    title,
    priority: 'none',
    status: 'open',
    createdAt: '2026-10-19T10:00:00.000Z',
    updatedAt: '2026-10-19T10:00:00.000Z',
    ...patch,
  });
}
it('shows the selected day and only includes overdue tasks when viewing today', () => {
  const tasks = [
    task('Today', { scheduledDate: today }),
    task('Earlier', { scheduledDate: '2026-10-20' }),
    task('Tomorrow', { scheduledDate: '2026-10-23' }),
    task('Undated'),
  ];
  expect(
    workspaceTasks(tasks, today, today, 'day')
      .map((t) => t.title)
      .sort(),
  ).toEqual(['Earlier', 'Today']);
  expect(
    workspaceTasks(tasks, '2026-10-23', today, 'day').map((t) => t.title),
  ).toEqual(['Tomorrow']);
  expect(workspaceTasks(tasks, today, today, 'all')).toHaveLength(4);
});
it('keeps unlimited favourites first, including future and undated tasks without mutating source order', () => {
  const tasks = [
    task('Ordinary', { priority: 'high' }),
    ...Array.from({ length: 5 }, (_, index) =>
      task(`Favourite ${index}`, {
        favorite: true,
        ...(index % 2 ? { scheduledDate: '2030-01-01' } : {}),
      }),
    ),
  ];
  const original = tasks.map((t) => t.id);
  expect(workspaceTasks(tasks, today, today, 'favorites')).toHaveLength(5);
  expect(workspaceTasks(tasks, today, today, 'all')[0]?.favorite).toBe(true);
  expect(tasks.map((t) => t.id)).toEqual(original);
});
it('combines search with each view and keeps completed/cancelled tasks out of open views', () => {
  const tasks = [
    task('Read book', { favorite: true, description: 'Evening chapter' }),
    task('Read paper'),
    task('Read finished', {
      status: 'completed',
      completedAt: '2026-10-20T10:00:00.000Z',
      favorite: true,
    }),
    task('Read cancelled', { status: 'cancelled' }),
  ];
  expect(
    workspaceTasks(tasks, today, today, 'favorites', 'READ evening').map(
      (t) => t.title,
    ),
  ).toEqual(['Read book']);
  expect(workspaceTasks(tasks, today, today, 'all')).toHaveLength(2);
  expect(
    workspaceTasks(tasks, today, today, 'completed').map((t) => t.title),
  ).toEqual(['Read finished']);
});
