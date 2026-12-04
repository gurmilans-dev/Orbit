import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OrbitDatabase } from '../db';
import { createGoal, deleteGoal, setGoalStatus, updateGoal } from './goals';
import {
  createProject,
  deleteProject,
  setProjectStatus,
  updateProject,
} from './projects';
import { createTask, requireTask, setTaskCompleted, updateTask } from './tasks';
import { setDailyPriority } from './daily-plans';
import { readWorkData } from './direction';
import {
  goalDraftSchema,
  projectDraftSchema,
  workStatusSchema,
} from '../../types/domain';
import {
  projectCompletionRatio,
  projectProgress,
} from '../../features/direction/direction-rules';
import { exportBackup, restoreBackup } from '../backup';
import { parseBackupText } from '../../lib/backup-format';

let database: OrbitDatabase;
beforeEach(() => {
  database = new OrbitDatabase(`orbit-direction-test-${crypto.randomUUID()}`);
});
afterEach(async () => {
  vi.useRealTimers();
  await database.delete();
});

describe('independent goals and optional project direction', () => {
  it('validates minimal goals/projects, horizons, civil target dates, statuses and references', async () => {
    expect(goalDraftSchema.parse({ title: ' A small goal ' })).toEqual({
      title: 'A small goal',
    });
    expect(projectDraftSchema.parse({ title: 'Independent project' })).toEqual({
      title: 'Independent project',
    });
    for (const input of [
      { title: ' ' },
      { title: 'A', targetDate: '2026-02-30' },
      { title: 'A', targetDate: '2026-10-19T00:00:00Z' },
      { title: 'A', horizon: 'forever' },
    ])
      expect(goalDraftSchema.safeParse(input).success).toBe(false);
    expect(
      projectDraftSchema.safeParse({ title: 'A', goalId: 'bad' }).success,
    ).toBe(false);
    const goal = await createGoal(database, {
      title: 'Small independent goal',
      targetDate: '2024-02-29',
    });
    const project = await createProject(database, {
      title: 'Independent project',
    });
    expect(goal.status).toBe('active');
    expect(project.goalId).toBeUndefined();
    expect((await readWorkData(database)).tasks).toEqual([]);
    await expect(
      createProject(database, { title: 'Orphan', goalId: crypto.randomUUID() }),
    ).rejects.toThrow('no longer exists');
    expect(await database.projects.count()).toBe(1);
    expect(workStatusSchema.safeParse('invalid').success).toBe(false);
  });

  it('edits and clears optional goal fields without rewriting identity or unrelated fields', async () => {
    const goal = await createGoal(database, {
      title: 'Long direction',
      horizon: 'long-term',
      targetDate: '2030-05-18',
      description: 'Keep this',
    });
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-20T10:00:00.000Z'));
    await updateGoal(database, goal.id, {
      title: 'Revised direction',
      targetDate: undefined,
      horizon: undefined,
    });
    database.close();
    await database.open();
    expect(await database.goals.get(goal.id)).toEqual({
      ...goal,
      title: 'Revised direction',
      targetDate: undefined,
      horizon: undefined,
      updatedAt: '2026-10-20T10:00:00.000Z',
    });
  });

  it('manual achievement, reopening, pause, archive and restore never cascade into child work', async () => {
    const goal = await createGoal(database, { title: 'Manual direction' });
    const project = await createProject(database, {
      title: 'Unfinished project',
      goalId: goal.id,
    });
    const task = await createTask(database, {
      title: 'Unfinished task',
      projectId: project.id,
    });
    for (const status of [
      'completed',
      'active',
      'paused',
      'active',
      'archived',
    ] as const)
      await setGoalStatus(database, goal.id, status);
    await expect(setGoalStatus(database, goal.id, 'completed')).rejects.toThrow(
      'Restore',
    );
    expect(await database.projects.get(project.id)).toEqual(project);
    expect(await database.tasks.get(task.id)).toEqual(task);
    await setGoalStatus(database, goal.id, 'active');
    await setTaskCompleted(database, task.id, true);
    await setProjectStatus(database, project.id, 'completed');
    expect((await database.goals.get(goal.id))?.status).toBe('active');
    await setTaskCompleted(database, task.id, false);
    expect((await database.projects.get(project.id))?.status).toBe('completed');
    await setProjectStatus(database, project.id, 'active');
    await setProjectStatus(database, project.id, 'paused');
    await setProjectStatus(database, project.id, 'archived');
    await expect(
      setProjectStatus(database, project.id, 'completed'),
    ).rejects.toThrow('Restore');
    await setProjectStatus(database, project.id, 'active');
    expect((await database.tasks.get(task.id))?.status).toBe('open');
    expect((await database.projects.get(project.id))?.goalId).toBe(goal.id);
  });

  it('changes/removes project goal links and task project links while keeping scheduling, priority and completion', async () => {
    const first = await createGoal(database, { title: 'First' });
    const second = await createGoal(database, { title: 'Second' });
    const project = await createProject(database, {
      title: 'Shared project',
      goalId: first.id,
    });
    await updateProject(database, project.id, {
      goalId: second.id,
      description: 'Edited context',
    });
    expect(
      await database.projects.where('goalId').equals(first.id).count(),
    ).toBe(0);
    const task = await createTask(database, {
      title: 'Existing independent work',
      scheduledDate: '2026-10-19',
      dueDate: '2026-10-25',
      priority: 'high',
    });
    await setDailyPriority(database, '2026-10-19', task.id, true);
    await setTaskCompleted(database, task.id, true);
    const before = await requireTask(database, task.id);
    await updateTask(database, task.id, { projectId: project.id });
    await updateTask(database, task.id, { scheduledDate: '2026-10-20' });
    expect((await database.tasks.get(task.id))?.projectId).toBe(project.id);
    expect(await database.dailyPlans.count()).toBe(0);
    await updateTask(database, task.id, {
      projectId: undefined,
      scheduledDate: '2026-10-19',
    });
    expect(await database.tasks.get(task.id)).toMatchObject({
      ...before,
      projectId: undefined,
      updatedAt: (await requireTask(database, task.id)).updatedAt,
    });
    await updateProject(database, project.id, { goalId: undefined });
    expect((await database.projects.get(project.id))?.goalId).toBeUndefined();
  });

  it('rejects invalid reassignment without changing an existing relationship', async () => {
    const goal = await createGoal(database, { title: 'Keep direction' });
    const project = await createProject(database, {
      title: 'Keep project',
      goalId: goal.id,
    });
    const task = await createTask(database, {
      title: 'Keep task',
      projectId: project.id,
    });
    await expect(
      updateProject(database, project.id, { goalId: crypto.randomUUID() }),
    ).rejects.toThrow();
    await expect(
      updateTask(database, task.id, { projectId: crypto.randomUUID() }),
    ).rejects.toThrow();
    expect(await database.projects.get(project.id)).toEqual(project);
    expect(await database.tasks.get(task.id)).toEqual(task);
  });

  it('deletes parents by detaching their children and preserves exact task state and Top 3 membership', async () => {
    const goal = await createGoal(database, { title: 'Removable direction' });
    const project = await createProject(database, {
      title: 'Surviving project',
      goalId: goal.id,
    });
    const task = await createTask(database, {
      title: 'Surviving activity',
      projectId: project.id,
      scheduledDate: '2026-10-19',
      dueDate: '2026-10-23',
      priority: 'high',
    });
    await setDailyPriority(database, '2026-10-19', task.id, true);
    await setTaskCompleted(database, task.id, true);
    const before = await requireTask(database, task.id);
    const plan = await database.dailyPlans.toArray();
    await deleteGoal(database, goal.id);
    expect(await database.goals.count()).toBe(0);
    expect((await database.projects.get(project.id))?.goalId).toBeUndefined();
    expect(await database.tasks.get(task.id)).toEqual(before);
    await deleteProject(database, project.id);
    database.close();
    await database.open();
    expect(await database.tasks.get(task.id)).toMatchObject({
      ...before,
      projectId: undefined,
      updatedAt: (await requireTask(database, task.id)).updatedAt,
    });
    expect(await database.dailyPlans.toArray()).toEqual(plan);
  });

  it('rolls back every detachment when deleting either parent fails partway through', async () => {
    const goal = await createGoal(database, { title: 'Protected direction' });
    const first = await createProject(database, {
      title: 'First child',
      goalId: goal.id,
    });
    const second = await createProject(database, {
      title: 'Second child',
      goalId: goal.id,
    });
    const one = await createTask(database, {
      title: 'First task',
      projectId: first.id,
    });
    const two = await createTask(database, {
      title: 'Second task',
      projectId: first.id,
    });
    const before = await readWorkData(database);
    const failProject = (_modifications: unknown, key: string) => {
      if (key === second.id)
        throw new Error('Synthetic second detachment failure');
    };
    database.projects.hook('updating', failProject);
    await expect(deleteGoal(database, goal.id)).rejects.toThrow('unchanged');
    database.projects.hook('updating').unsubscribe(failProject);
    expect(await readWorkData(database)).toEqual(before);
    const failTask = (_modifications: unknown, key: string) => {
      if (key === two.id)
        throw new Error('Synthetic second task detachment failure');
    };
    database.tasks.hook('updating', failTask);
    await expect(deleteProject(database, first.id)).rejects.toThrow(
      'unchanged',
    );
    database.tasks.hook('updating').unsubscribe(failTask);
    expect(await database.tasks.get(one.id)).toEqual(one);
    expect(await readWorkData(database)).toEqual(before);
  });

  it('retains saved data when create/edit/status writes fail', async () => {
    const goal = await createGoal(database, { title: 'Saved goal' });
    const project = await createProject(database, { title: 'Saved project' });
    const fail = () => {
      throw new DOMException('Synthetic quota', 'QuotaExceededError');
    };
    database.goals.hook('creating', fail);
    database.projects.hook('creating', fail);
    await expect(createGoal(database, { title: 'Unsaved' })).rejects.toThrow(
      'could not',
    );
    await expect(createProject(database, { title: 'Unsaved' })).rejects.toThrow(
      'could not',
    );
    database.goals.hook('creating').unsubscribe(fail);
    database.projects.hook('creating').unsubscribe(fail);
    database.goals.hook('updating', fail);
    database.projects.hook('updating', fail);
    await expect(
      updateGoal(database, goal.id, { title: 'Unsaved edit' }),
    ).rejects.toThrow();
    await expect(
      setGoalStatus(database, goal.id, 'completed'),
    ).rejects.toThrow();
    await expect(
      updateProject(database, project.id, { title: 'Unsaved edit' }),
    ).rejects.toThrow();
    await expect(
      setProjectStatus(database, project.id, 'completed'),
    ).rejects.toThrow();
    database.goals.hook('updating').unsubscribe(fail);
    database.projects.hook('updating').unsubscribe(fail);
    expect(await database.goals.get(goal.id)).toEqual(goal);
    expect(await database.projects.get(project.id)).toEqual(project);
  });

  it('serializes a parent deletion against another connection assigning that parent', async () => {
    const goal = await createGoal(database, { title: 'Concurrent direction' });
    const project = await createProject(database, {
      title: 'Independent child',
    });
    const other = new OrbitDatabase(database.name);
    try {
      await other.open();
      await Promise.allSettled([
        deleteGoal(database, goal.id),
        updateProject(other, project.id, { goalId: goal.id }),
      ]);
      expect(await database.goals.get(goal.id)).toBeUndefined();
      expect((await database.projects.get(project.id))?.goalId).toBeUndefined();
      await readWorkData(database);
    } finally {
      other.close();
    }
  });

  it('roundtrips direction records through the current backup contract using actual goal/project operations', async () => {
    const goal = await createGoal(database, {
      title: 'Backed-up direction',
      horizon: 'long-term',
      targetDate: '2030-12-31',
    });
    const project = await createProject(database, {
      title: 'Backed-up work',
      goalId: goal.id,
    });
    await createTask(database, {
      title: 'Backed-up activity',
      projectId: project.id,
    });
    await setGoalStatus(database, goal.id, 'completed');
    await setProjectStatus(database, project.id, 'archived');
    const backup = parseBackupText(await exportBackup(database));
    expect(backup.formatVersion).toBe(8);
    expect(backup.schemaVersion).toBe(9);
    await deleteGoal(database, goal.id);
    await deleteProject(database, project.id);
    await restoreBackup(database, backup);
    expect(parseBackupText(await exportBackup(database)).data).toEqual(
      backup.data,
    );
  });

  it('reports corrupt records/references without silently changing them', async () => {
    const project = await createProject(database, {
      title: 'Synthetic corrupt relation',
    });
    await database.projects.update(project.id, { goalId: crypto.randomUUID() });
    await expect(readWorkData(database)).rejects.toThrow('could not be loaded');
    expect(await database.projects.count()).toBe(1);
  });
});

it('counts real non-cancelled task completion without changing project/goal success', async () => {
  expect(projectProgress([])).toBe('No tasks yet.');
  const open = await createTask(database, { title: 'Open' });
  const complete = await createTask(database, { title: 'Completed' });
  await setTaskCompleted(database, complete.id, true);
  const completed = await database.tasks.get(complete.id);
  if (!completed) throw new Error('Missing fixture');
  expect(projectProgress([open])).toBe('0 of 1 non-cancelled tasks completed.');
  expect(projectProgress([completed])).toBe(
    '1 of 1 non-cancelled tasks completed.',
  );
  expect(
    projectProgress([
      open,
      completed,
      { ...open, id: crypto.randomUUID(), status: 'cancelled' },
    ]),
  ).toBe('1 of 2 non-cancelled tasks completed · 1 cancelled.');
  expect(projectCompletionRatio([])).toBeUndefined();
  expect(
    projectCompletionRatio([
      { ...open, id: crypto.randomUUID(), status: 'cancelled' },
    ]),
  ).toBeUndefined();
  expect(
    projectCompletionRatio([
      open,
      completed,
      { ...open, id: crypto.randomUUID(), status: 'cancelled' },
    ]),
  ).toBe(0.5);
});
