import type { Goal, Task } from '../../types/domain';
import { ActionError } from '../../lib/action-errors';
import { pick } from '../../i18n/active';
import { directionStatusMessages } from './direction-messages';

export function assertWorkTransition(
  before: Goal['status'],
  after: Goal['status'],
): void {
  if (before === 'archived' && after !== 'active' && after !== 'archived')
    throw new ActionError(
      'Restore this item as active before changing its status.',
    );
  if (before === 'completed' && after === 'paused')
    throw new ActionError('Reopen this item before pausing it.');
}

export function projectProgress(tasks: Task[]): string {
  const t = pick(directionStatusMessages);
  if (!tasks.length) return t.noTasks;
  const cancelled = tasks.filter((task) => task.status === 'cancelled').length;
  const completed = tasks.filter((task) => task.status === 'completed').length;
  const total = tasks.length - cancelled;
  return t.progress(completed, total, cancelled);
}

/** Completed share of non-cancelled tasks (0–1), or undefined when nothing can be measured. */
export function projectCompletionRatio(tasks: Task[]): number | undefined {
  const counted = tasks.filter((task) => task.status !== 'cancelled');
  if (!counted.length) return undefined;
  return (
    counted.filter((task) => task.status === 'completed').length /
    counted.length
  );
}

export function workStatusLabel(status: Goal['status'], goal = false): string {
  const t = pick(directionStatusMessages);
  return status === 'completed' && goal ? t.achieved : t.status[status];
}
