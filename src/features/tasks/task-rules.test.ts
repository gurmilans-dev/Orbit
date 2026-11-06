import { describe, expect, it } from 'vitest';
import { isOverdueActivity, orderedTasks } from './task-rules';
import { taskSchema } from '../../types/domain';

const now = '2026-10-19T10:00:00.000Z';
const task = taskSchema.parse({
  id: crypto.randomUUID(),
  title: 'Synthetic task',
  priority: 'none',
  status: 'open',
  createdAt: now,
  updatedAt: now,
});
describe('daily task classification', () => {
  it('uses missed scheduled days, independently from deadlines or unscheduled work', () => {
    expect(
      isOverdueActivity(
        { ...task, scheduledDate: '2026-10-18', dueDate: '2026-12-01' },
        '2026-10-19',
      ),
    ).toBe(true);
    expect(
      isOverdueActivity({ ...task, dueDate: '2026-10-01' }, '2026-10-19'),
    ).toBe(false);
    expect(
      isOverdueActivity(
        { ...task, scheduledDate: '2026-10-19', dueDate: '2026-10-01' },
        '2026-10-19',
      ),
    ).toBe(false);
    expect(
      isOverdueActivity(
        {
          ...task,
          status: 'completed',
          completedAt: now,
          scheduledDate: '2026-10-18',
        },
        '2026-10-19',
      ),
    ).toBe(false);
  });
  it('sorts by general priority without mutating persisted records', () => {
    const high = {
      ...task,
      id: crypto.randomUUID(),
      priority: 'high' as const,
    };
    const input = [task, high];
    expect(orderedTasks(input)).toEqual([high, task]);
    expect(input).toEqual([task, high]);
  });
});
