import { expect, test } from './fixtures';
import { createGoalThroughUI } from './direction-helpers';
import {
  createRewardThroughUI,
  rewardRow,
  writeReflection,
} from './release-helpers';

test('user-written reward and reflection text renders literally without executing HTML or making external requests', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await createGoalThroughUI(page, 'Synthetic privacy source');
  const text =
    '<img src="https://example.invalid/private" onerror="globalThis.orbitUnsafe=true">';
  await createRewardThroughUI(
    page,
    text,
    'goal_achieved',
    'Synthetic privacy source',
  );
  await expect(rewardRow(page, text)).toContainText(text);
  await page.goto('/#/review');
  await writeReflection(
    page,
    text,
    '<script>globalThis.orbitUnsafe=true</script>',
  );
  await page.reload();
  await expect(page.locator('.reflection-notes')).toContainText(text);
  expect(await page.evaluate(() => 'orbitUnsafe' in window)).toBe(false);
  await expect(page.locator('main img, main script')).toHaveCount(0);
  const transition = await page
    .getByRole('button', { name: 'Edit reflection', exact: true })
    .evaluate((button) => getComputedStyle(button).transitionDuration);
  expect(transition.split(',').every((value) => parseFloat(value) === 0)).toBe(
    true,
  );
});

test('profile representative large local data without loading unrelated task/history rows into weekly summaries', async ({
  page,
}, info) => {
  test.setTimeout(600_000);
  await page.clock.setFixedTime(new Date('2026-10-19T10:00:00Z'));
  await page.goto('/#/today');
  await expect(
    page.getByRole('heading', { name: 'Tasks', exact: true }),
  ).toBeVisible();
  const initial = await page.evaluate(() => {
    const entry = performance.getEntriesByType('navigation')[0];
    return entry instanceof PerformanceNavigationTiming
      ? {
          domContentLoadedMs: entry.domContentLoadedEventEnd,
          transferBytes: entry.transferSize,
        }
      : null;
  });
  const seedStarted = performance.now();
  await page.evaluate(async () => {
    const profileId = (group: number, index: number) =>
      `${group.toString(16).padStart(8, '0')}-0000-4000-8000-${index.toString(16).padStart(12, '0')}`;
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('orbit');
      open.onerror = () =>
        reject(
          open.error ?? new Error('Synthetic profile database unavailable'),
        );
      open.onsuccess = () => {
        const database = open.result;
        const transaction = database.transaction(
          [
            'goals',
            'projects',
            'tasks',
            'habits',
            'habitCompletions',
            'rewards',
          ],
          'readwrite',
        );
        const base = {
          createdAt: '2026-10-01T10:00:00.000Z',
          updatedAt: '2026-10-19T10:00:00.000Z',
        };
        const projects: string[] = [];
        for (let index = 0; index < 100; index++) {
          const goalId = profileId(1, index);
          const projectId = profileId(2, index);
          const habitId = profileId(3, index);
          projects.push(projectId);
          transaction.objectStore('goals').add({
            ...base,
            id: goalId,
            title: `Synthetic profile goal ${index}`,
            status: 'active',
          });
          transaction.objectStore('projects').add({
            ...base,
            id: projectId,
            title: `Synthetic profile project ${index}`,
            goalId,
            status: 'active',
          });
          transaction.objectStore('habits').add({
            ...base,
            id: habitId,
            title: `Synthetic profile habit ${index}`,
            status: 'active',
            schedule: { kind: 'weekly_target', target: 4 },
          });
          for (let day = 5; day <= 19; day++)
            transaction.objectStore('habitCompletions').add({
              id: profileId(4, index * 100 + day),
              habitId,
              date: `2026-10-${String(day).padStart(2, '0')}`,
              completedAt: '2026-10-19T10:00:00.000Z',
            });
          transaction.objectStore('rewards').add({
            ...base,
            id: profileId(5, index),
            title: `Synthetic profile reward ${index}`,
            status: 'active',
            condition: { kind: 'habit_weekly', sourceId: habitId, target: 1 },
          });
        }
        for (let index = 0; index < 10000; index++)
          transaction.objectStore('tasks').add({
            ...base,
            id: profileId(6, index),
            title: `Synthetic profile task ${index}`,
            projectId: projects[index % 100],
            scheduledDate: '2026-10-01',
            status: 'completed',
            priority: 'none',
            completedAt:
              index < 100
                ? '2026-10-19T10:00:00.000Z'
                : '2026-10-01T10:00:00.000Z',
          });
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
        transaction.onerror = () => {
          database.close();
          reject(
            transaction.error ?? new Error('Synthetic profile fixture failed'),
          );
        };
      };
    });
  });
  const seedWriteMs = Math.round(performance.now() - seedStarted);
  const measurements: Record<string, number> = {};
  for (const [route, ready] of [
    ['review', 'Completed tasks · 100'],
    ['rewards', 'Synthetic profile reward 0'],
    ['projects', 'Synthetic profile project 0'],
    ['planner', 'Planner'],
    ['today', 'Tasks'],
  ] as const) {
    const started = performance.now();
    await page.goto(`/#/${route}`);
    await expect(
      page.getByRole('heading', { name: ready, exact: true }),
    ).toBeVisible();
    if (route === 'review') {
      await expect(
        page
          .getByRole('region', { name: 'Habits & rituals', exact: true })
          .locator('.direction-row'),
      ).toHaveCount(100);
    }
    if (route === 'planner' || route === 'today')
      await expect(
        page.getByRole('status').filter({ hasText: /^Loading/ }),
      ).toHaveCount(0);
    measurements[route] = Math.round(performance.now() - started);
  }
  await info.attach('local-performance-profile', {
    body: JSON.stringify(
      {
        initial,
        seedWriteMs,
        dataset: {
          tasks: 10000,
          habits: 100,
          habitCompletions: 1500,
          goals: 100,
          projects: 100,
          rewards: 100,
        },
        navigationToReadyMs: measurements,
      },
      null,
      2,
    ),
    contentType: 'application/json',
  });
});

test('a reflection draft stays with its original week at midnight and cannot overwrite a newer reflection from another tab', async ({
  page,
  context,
}) => {
  await page.clock.install({ time: new Date('2026-10-25T22:59:50Z') });
  await page.goto('/#/review');
  await page
    .getByRole('button', { name: 'Write reflection', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Weekly reflection',
    exact: true,
  });
  await editor
    .getByLabel('What went well?', { exact: true })
    .fill('Synthetic Sunday reflection');
  await page.clock.fastForward(20100);
  await expect(editor).toContainText('Week of 19 Oct 2026');
  await expect(
    editor.getByLabel('What went well?', { exact: true }),
  ).toHaveValue('Synthetic Sunday reflection');
  await editor
    .getByRole('button', { name: 'Save reflection', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await expect(page.getByLabel('Week containing', { exact: true })).toHaveValue(
    '2026-10-26',
  );
  await page
    .getByRole('button', { name: 'Previous week', exact: true })
    .click();
  await expect(page.locator('.reflection-notes')).toContainText(
    'Synthetic Sunday reflection',
  );
  await page
    .getByRole('button', { name: 'Edit reflection', exact: true })
    .click();
  await editor
    .getByLabel('What went well?', { exact: true })
    .fill('Synthetic unsaved draft');
  const other = await context.newPage();
  await other.clock.install({ time: new Date('2026-10-26T10:00:00Z') });
  await other.goto('/#/review');
  await other
    .getByRole('button', { name: 'Previous week', exact: true })
    .click();
  await expect(other.locator('.reflection-notes')).toContainText(
    'Synthetic Sunday reflection',
  );
  await writeReflection(other, 'Synthetic newer notes from another tab');
  await editor
    .getByRole('button', { name: 'Save reflection', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText('notes changed');
  await expect(
    editor.getByLabel('What went well?', { exact: true }),
  ).toHaveValue('Synthetic unsaved draft');
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
  await editor
    .getByRole('button', { name: 'Discard changes', exact: true })
    .click();
  await expect(page.locator('.reflection-notes')).toContainText(
    'Synthetic newer notes from another tab',
  );
  await other.close();
});
