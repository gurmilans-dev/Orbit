import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OrbitDatabase } from './db';
import { exportBackup, restoreBackup } from './backup';
import { createTask } from './repositories/tasks';
import { createHabit, setHabitCompleted } from './repositories/habits';
import { createCalendarEvent } from './repositories/calendar-events';
import { captureInboxItem } from './repositories/inbox';
import { setDailyPriority } from './repositories/daily-plans';
import {
  parseBackupText,
  MAX_BACKUP_BYTES,
  validateBackup,
  type OrbitBackup,
} from '../lib/backup-format';

let database: OrbitDatabase;
let backup: OrbitBackup;
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-19T10:00:00.000Z'));
  database = new OrbitDatabase(`orbit-backup-test-${crypto.randomUUID()}`);
  const now = new Date().toISOString();
  const goalId = crypto.randomUUID();
  const projectId = crypto.randomUUID();
  await database.goals.add({
    id: goalId,
    title: 'Synthetic goal',
    status: 'active',
    createdAt: now,
    updatedAt: now,
  });
  await database.projects.add({
    id: projectId,
    goalId,
    title: 'Synthetic project',
    status: 'active',
    createdAt: now,
    updatedAt: now,
  });
  const task = await createTask(database, {
    title: 'Synthetic linked task',
    projectId,
    scheduledDate: '2026-10-19',
  });
  await setDailyPriority(database, '2026-10-19', task.id, true);
  await captureInboxItem(database, 'Synthetic Inbox record');
  const habit = await createHabit(database, {
    title: 'Synthetic backup ritual',
    schedule: { kind: 'weekly_target', target: 4 },
  });
  await setHabitCompleted(database, habit.id, '2026-10-19', true);
  await createCalendarEvent(database, {
    title: 'Synthetic backup appointment',
    startsAt: '2026-10-19T08:00:00.123Z',
    endsAt: '2026-10-19T09:00:00.456Z',
    timeZone: 'Europe/Rome',
  });
  backup = parseBackupText(await exportBackup(database));
});
afterEach(async () => {
  vi.useRealTimers();
  await database.delete();
});

describe('backup ownership and atomic replacement', () => {
  it('normalizes supported Phase 2 backups to empty habit stores without fabricating history', async () => {
    const data = {
      goals: backup.data.goals,
      projects: backup.data.projects,
      tasks: backup.data.tasks,
      inboxItems: backup.data.inboxItems,
      dailyPlans: backup.data.dailyPlans,
    };
    const legacy = {
      app: 'orbit',
      formatVersion: 1,
      schemaVersion: 2,
      exportedAt: backup.exportedAt,
      data,
    };
    const normalized = validateBackup(legacy);
    expect(normalized.formatVersion).toBe(7);
    expect(normalized.data.habits).toEqual([]);
    expect(normalized.data.habitCompletions).toEqual([]);
    await restoreBackup(database, legacy);
    expect(await database.habits.count()).toBe(0);
    expect(await database.habitCompletions.count()).toBe(0);
    expect(parseBackupText(await exportBackup(database)).data).toEqual({
      ...data,
      habits: [],
      habitCompletions: [],
      calendarEvents: [],
      rewards: [],
      rewardRedemptions: [],
      weeklyReviews: [],
    });
  });
  it('normalizes Phase 3 backups while preserving habits and clearing absent calendar events', async () => {
    const data = {
      goals: backup.data.goals,
      projects: backup.data.projects,
      tasks: backup.data.tasks,
      inboxItems: backup.data.inboxItems,
      dailyPlans: backup.data.dailyPlans,
      habits: backup.data.habits,
      habitCompletions: backup.data.habitCompletions,
    };
    const legacy = { ...backup, formatVersion: 2, schemaVersion: 3, data };
    await restoreBackup(database, legacy);
    expect(parseBackupText(await exportBackup(database)).data).toEqual({
      ...data,
      calendarEvents: [],
      rewards: [],
      rewardRedemptions: [],
      weeklyReviews: [],
    });
  });
  it('rejects duplicate events, unknown fields, invalid zones, instants and durations before any write', async () => {
    const event = backup.data.calendarEvents[0];
    if (!event) throw new Error('Missing event fixture');
    const invalid = [
      [event, event],
      [{ ...event, timeZone: '+02:00' }],
      [{ ...event, startsAt: '2026-10-19' }],
      [{ ...event, startsAt: '2026-10-19T10:00:00+02:00' }],
      [{ ...event, endsAt: event.startsAt }],
      [{ ...event, endsAt: '2026-10-18T08:00:00.000Z' }],
      [{ ...event, id: 'invalid' }],
      [{ ...event, externalId: 'unsupported' }],
    ];
    for (const calendarEvents of invalid) {
      await expect(
        restoreBackup(database, {
          ...backup,
          data: { ...backup.data, calendarEvents },
        }),
      ).rejects.toThrow('Invalid Orbit backup');
      expect(parseBackupText(await exportBackup(database)).data).toEqual(
        backup.data,
      );
    }
  });
  it('rejects orphan/duplicate/future completions, invalid schedules and archive states before replacement', async () => {
    const habit = backup.data.habits[0];
    const completion = backup.data.habitCompletions[0];
    if (!habit || !completion) throw new Error('Missing habit backup fixture');
    const invalid = [
      {
        ...backup,
        data: {
          ...backup.data,
          habitCompletions: [{ ...completion, habitId: crypto.randomUUID() }],
        },
      },
      {
        ...backup,
        data: {
          ...backup.data,
          habitCompletions: [
            completion,
            { ...completion, id: crypto.randomUUID() },
          ],
        },
      },
      {
        ...backup,
        data: { ...backup.data, habitCompletions: [completion, completion] },
      },
      {
        ...backup,
        data: {
          ...backup.data,
          habitCompletions: [{ ...completion, date: '2026-10-20' }],
        },
      },
      {
        ...backup,
        data: {
          ...backup.data,
          habitCompletions: [{ ...completion, date: '2026-02-30' }],
        },
      },
      { ...backup, data: { ...backup.data, habits: [habit, habit] } },
      {
        ...backup,
        data: {
          ...backup.data,
          habits: [
            { ...habit, schedule: { kind: 'weekly_target', target: 8 } },
          ],
        },
      },
      {
        ...backup,
        data: {
          ...backup.data,
          habits: [
            { ...habit, schedule: { kind: 'specific_weekdays', days: [] } },
          ],
        },
      },
      {
        ...backup,
        data: { ...backup.data, habits: [{ ...habit, status: 'archived' }] },
      },
    ];
    for (const input of invalid) {
      await expect(restoreBackup(database, input)).rejects.toThrow(
        'Invalid Orbit backup',
      );
      expect(parseBackupText(await exportBackup(database)).data).toEqual(
        backup.data,
      );
    }
  });
  it('rejects oversized UTF-8 input before parsing or changing records', async () => {
    const oversized = 'é'.repeat(MAX_BACKUP_BYTES / 2 + 1);
    expect(() => parseBackupText(oversized)).toThrow('20 MiB');
    expect(parseBackupText(await exportBackup(database)).data).toEqual(
      backup.data,
    );
  });
  it('exports versioned collections and restores their complete relationships', async () => {
    expect(backup.app).toBe('orbit');
    expect(backup.formatVersion).toBe(7);
    expect(backup.schemaVersion).toBe(8);
    expect(backup.data.habitCompletions[0]?.habitId).toBe(
      backup.data.habits[0]?.id,
    );
    expect(backup.data.tasks[0]?.projectId).toBe(backup.data.projects[0]?.id);
    expect(backup.data.projects[0]?.goalId).toBe(backup.data.goals[0]?.id);
    expect(backup.data.dailyPlans[0]?.taskIds).toEqual([
      backup.data.tasks[0]?.id,
    ]);
    await createTask(database, { title: 'Synthetic change after export' });
    await restoreBackup(database, backup);
    expect(parseBackupText(await exportBackup(database)).data).toEqual(
      backup.data,
    );
    database.close();
    await database.open();
    expect(parseBackupText(await exportBackup(database)).data).toEqual(
      backup.data,
    );
  });
  it('rejects invalid JSON and unsupported formats before any write', async () => {
    expect(() => parseBackupText('{ broken')).toThrow('not valid JSON');
    for (const input of [
      {},
      { ...backup, formatVersion: 99 },
      { ...backup, schemaVersion: 1 },
      { ...backup, app: 'other' },
    ]) {
      await expect(restoreBackup(database, input)).rejects.toThrow(
        'Invalid Orbit backup',
      );
      expect(parseBackupText(await exportBackup(database)).data).toEqual(
        backup.data,
      );
    }
  });
  it('rejects duplicate IDs, missing references, unknown fields and inconsistent completion', async () => {
    const task = backup.data.tasks[0];
    const project = backup.data.projects[0];
    if (!task || !project) throw new Error('Missing backup fixture');
    const invalid = [
      { ...backup, data: { ...backup.data, tasks: [task, task] } },
      {
        ...backup,
        data: {
          ...backup.data,
          tasks: [{ ...task, projectId: crypto.randomUUID() }],
        },
      },
      {
        ...backup,
        data: {
          ...backup.data,
          projects: [{ ...project, goalId: crypto.randomUUID() }],
        },
      },
      { ...backup, data: { ...backup.data, tasks: [{ ...task, title: ' ' }] } },
      {
        ...backup,
        data: {
          ...backup.data,
          tasks: [{ ...task, scheduledDate: '2026-02-30' }],
        },
      },
      {
        ...backup,
        data: { ...backup.data, tasks: [{ ...task, status: 'completed' }] },
      },
      {
        ...backup,
        data: {
          ...backup.data,
          tasks: [{ ...task, futureField: 'Do not silently strip this' }],
        },
      },
      {
        ...backup,
        data: {
          ...backup.data,
          dailyPlans: [
            {
              date: '2026-10-20',
              taskIds: [task.id],
              updatedAt: task.updatedAt,
            },
          ],
        },
      },
      {
        ...backup,
        data: {
          ...backup.data,
          dailyPlans: [...backup.data.dailyPlans, ...backup.data.dailyPlans],
        },
      },
    ];
    for (const input of invalid) {
      expect(() => validateBackup(input)).toThrow();
      await expect(restoreBackup(database, input)).rejects.toThrow();
      expect(parseBackupText(await exportBackup(database)).data).toEqual(
        backup.data,
      );
    }
  });
  it('rolls back clears and all inserted collections if the final store write fails', async () => {
    const replacement = structuredClone(backup);
    if (replacement.data.goals[0])
      replacement.data.goals[0].title = 'Replacement synthetic goal';
    const fail = () => {
      throw new DOMException(
        'Synthetic restore quota failure',
        'QuotaExceededError',
      );
    };
    database.calendarEvents.hook('creating', fail);
    await expect(restoreBackup(database, replacement)).rejects.toThrow(
      'previous local data was kept',
    );
    database.calendarEvents.hook('creating').unsubscribe(fail);
    expect(parseBackupText(await exportBackup(database)).data).toEqual(
      backup.data,
    );
  });
  it('can deliberately restore an empty valid backup without keeping stale records', async () => {
    await restoreBackup(database, {
      ...backup,
      data: {
        goals: [],
        projects: [],
        tasks: [],
        inboxItems: [],
        dailyPlans: [],
        habits: [],
        habitCompletions: [],
        calendarEvents: [],
        rewards: [],
        rewardRedemptions: [],
        weeklyReviews: [],
      },
    });
    for (const table of database.tables) expect(await table.count()).toBe(0);
  });
});
