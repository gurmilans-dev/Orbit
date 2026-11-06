import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OrbitDatabase } from '../db';
import {
  createHabit,
  updateHabit,
  setHabitArchived,
  deleteHabit,
  setHabitCompleted,
  readHabitData,
} from './habits';

let database: OrbitDatabase;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-19T10:00:00.000Z'));
  database = new OrbitDatabase(`orbit-habits-test-${crypto.randomUUID()}`);
});
afterEach(async () => {
  vi.useRealTimers();
  await database.delete();
});
const draft = {
  title: '  Synthetic routine  ',
  schedule: { kind: 'daily' },
} as const;

describe('habit persistence and history safety', () => {
  it('validates creation, surfaces quota failure and reopens preserved data without task records', async () => {
    await expect(
      createHabit(database, { ...draft, title: ' ' }),
    ).rejects.toThrow();
    const habit = await createHabit(database, draft);
    expect(habit.title).toBe('Synthetic routine');
    const fail = () => {
      throw new DOMException('Synthetic quota', 'QuotaExceededError');
    };
    database.habits.hook('creating', fail);
    await expect(createHabit(database, draft)).rejects.toThrow(
      'could not be saved',
    );
    database.habits.hook('creating').unsubscribe(fail);
    await setHabitCompleted(database, habit.id, '2026-10-19', true);
    database.close();
    await database.open();
    const data = await readHabitData(database);
    expect(data.habits).toEqual([habit]);
    expect(data.completions).toHaveLength(1);
    expect(await database.tasks.count()).toBe(0);
  });
  it('preserves completion history and unrelated fields during edits, archive and restore', async () => {
    const habit = await createHabit(database, {
      ...draft,
      description: 'Keep this context',
    });
    await setHabitCompleted(database, habit.id, '2026-10-18', true);
    const history = await database.habitCompletions.toArray();
    vi.setSystemTime(new Date('2026-10-19T11:00:00.000Z'));
    await updateHabit(database, habit.id, {
      schedule: { kind: 'specific_weekdays', days: [1, 3, 5] },
    });
    await setHabitArchived(database, habit.id, true);
    expect(await database.habits.get(habit.id)).toMatchObject({
      description: habit.description,
      createdAt: habit.createdAt,
      status: 'archived',
      archivedAt: '2026-10-19T11:00:00.000Z',
    });
    await expect(
      setHabitCompleted(database, habit.id, '2026-10-19', true),
    ).rejects.toThrow('Restore this habit');
    await setHabitArchived(database, habit.id, false);
    const restored = await database.habits.get(habit.id);
    expect(restored?.status).toBe('active');
    expect(restored?.archivedAt).toBeUndefined();
    expect(restored?.updatedAt).toBe('2026-10-19T11:00:00.000Z');
    expect(await database.habitCompletions.toArray()).toEqual(history);
  });
  it('serializes duplicate intents across connections and enforces uniqueness even outside the repository', async () => {
    const habit = await createHabit(database, draft);
    const other = new OrbitDatabase(database.name);
    try {
      await Promise.all(
        [database, other, database, other].map((connection) =>
          setHabitCompleted(connection, habit.id, '2026-10-19', true),
        ),
      );
      const history = await database.habitCompletions.toArray();
      expect(history).toHaveLength(1);
      const completion = history[0];
      if (!completion) throw new Error('Missing completion fixture');
      await expect(
        database.habitCompletions.add({
          ...completion,
          id: crypto.randomUUID(),
        }),
      ).rejects.toMatchObject({ name: 'ConstraintError' });
      await setHabitCompleted(database, habit.id, '2026-10-19', true);
      expect(await database.habitCompletions.toArray()).toEqual(history);
    } finally {
      other.close();
    }
  });
  it('rejects future/invalid dates and missing habits without inserting orphans', async () => {
    const habit = await createHabit(database, draft);
    for (const date of ['2026-10-20', '2026-02-30'])
      await expect(
        setHabitCompleted(database, habit.id, date, true),
      ).rejects.toThrow();
    await expect(
      setHabitCompleted(database, crypto.randomUUID(), '2026-10-19', true),
    ).rejects.toThrow();
    expect(await database.habitCompletions.count()).toBe(0);
  });
  it('undoes only the chosen date and keeps a failed write in its prior state', async () => {
    const habit = await createHabit(database, draft);
    await setHabitCompleted(database, habit.id, '2026-10-18', true);
    const fail = () => {
      throw new Error('Synthetic completion failure');
    };
    database.habitCompletions.hook('creating', fail);
    await expect(
      setHabitCompleted(database, habit.id, '2026-10-19', true),
    ).rejects.toThrow('previous state is unchanged');
    database.habitCompletions.hook('creating').unsubscribe(fail);
    await setHabitCompleted(database, habit.id, '2026-10-19', true);
    database.habitCompletions.hook('deleting', fail);
    await expect(
      setHabitCompleted(database, habit.id, '2026-10-19', false),
    ).rejects.toThrow();
    database.habitCompletions.hook('deleting').unsubscribe(fail);
    expect(await database.habitCompletions.count()).toBe(2);
    await setHabitCompleted(database, habit.id, '2026-10-19', false);
    await setHabitCompleted(database, habit.id, '2026-10-19', false);
    expect(
      (await database.habitCompletions.toArray()).map((item) => item.date),
    ).toEqual(['2026-10-18']);
  });
  it('rolls back related deletion on failure, then deletes only that habit and its history', async () => {
    const habit = await createHabit(database, draft);
    const unrelated = await createHabit(database, {
      ...draft,
      title: 'Unrelated synthetic habit',
    });
    await setHabitCompleted(database, habit.id, '2026-10-19', true);
    await setHabitCompleted(database, unrelated.id, '2026-10-19', true);
    const fail = () => {
      throw new Error('Synthetic habit deletion failure');
    };
    database.habits.hook('deleting', fail);
    await expect(deleteHabit(database, habit.id)).rejects.toThrow(
      'history were kept',
    );
    database.habits.hook('deleting').unsubscribe(fail);
    expect(await database.habits.count()).toBe(2);
    expect(await database.habitCompletions.count()).toBe(2);
    await deleteHabit(database, habit.id);
    expect(
      (await database.habitCompletions.toArray()).map((item) => item.habitId),
    ).toEqual([unrelated.id]);
    expect(await database.habits.get(unrelated.id)).toEqual(unrelated);
  });
});
