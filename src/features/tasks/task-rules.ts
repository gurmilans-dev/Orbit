import type { Task } from '../../types/domain';

const priorityOrder = { high: 0, medium: 1, low: 2, none: 3 };
export function orderedTasks(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (a, b) =>
      priorityOrder[a.priority] - priorityOrder[b.priority] ||
      a.createdAt.localeCompare(b.createdAt) ||
      a.id.localeCompare(b.id),
  );
}
export function isOverdueActivity(task: Task, today: string): boolean {
  return (
    task.status === 'open' &&
    task.scheduledDate !== undefined &&
    task.scheduledDate < today
  );
}
