import type { Task } from '../../types/domain';
import { matchesSearch } from '../../lib/collection-search';
import { isOverdueActivity, orderedTasks } from '../tasks/task-rules';

export const taskViews = ['day', 'all', 'favorites', 'completed'] as const;
export type TaskView = (typeof taskViews)[number];

export function workspaceTasks(
  tasks: Task[],
  day: string,
  today: string,
  view: TaskView,
  query = '',
): Task[] {
  return orderedTasks(
    tasks.filter((task) => {
      if (!matchesSearch(query, task.title, task.description)) return false;
      if (view === 'completed') return task.status === 'completed';
      if (task.status !== 'open') return false;
      if (view === 'favorites') return task.favorite === true;
      if (view === 'all') return true;
      return (
        task.scheduledDate === day ||
        (day === today && isOverdueActivity(task, today))
      );
    }),
  ).sort((a, b) => Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)));
}
