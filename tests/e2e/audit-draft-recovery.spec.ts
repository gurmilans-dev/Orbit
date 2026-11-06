import { expect, test } from './fixtures';
import {
  createGoalThroughUI,
  createProjectThroughUI,
} from './direction-helpers';
import {
  createEventThroughUI,
  downloadBackup,
  openEventAction,
} from './event-helpers';
import { addTodayTask } from './task-helpers';

test('task edits survive midnight and completion in another tab without overwriting the completion', async ({
  page,
  context,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T21:59:50Z') });
  await page.goto('/#/today');
  await addTodayTask(page, 'Synthetic midnight task');
  await page
    .getByLabel('Actions for Synthetic midnight task', { exact: true })
    .click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit task', exact: true });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic saved midnight edit');
  await editor
    .getByLabel('Description', { exact: true })
    .fill('Synthetic description kept through midnight.');
  await page.clock.fastForward(11000);
  await expect(page.getByLabel('Plan for', { exact: true })).toHaveValue(
    '2026-10-20',
  );
  await expect(editor).toBeVisible();
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic saved midnight edit',
  );
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await expect(page.getByRole('region', { name: 'Tasks' })).toContainText(
    'Synthetic saved midnight edit',
  );
  await page
    .getByLabel('Actions for Synthetic saved midnight edit', { exact: true })
    .click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic edit kept after external completion');
  const other = await context.newPage();
  await other.goto('/#/today');
  await other
    .getByRole('checkbox', {
      name: 'Complete Synthetic saved midnight edit',
      exact: true,
    })
    .click();
  await expect(other.getByRole('region', { name: 'Tasks' })).not.toContainText(
    'Synthetic saved midnight edit',
  );
  await expect(editor).toBeVisible();
  await expect(editor.getByLabel('Description', { exact: true })).toHaveValue(
    'Synthetic description kept through midnight.',
  );
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  const backup = await downloadBackup(page);
  expect(backup.data.tasks[0]).toMatchObject({
    title: 'Synthetic edit kept after external completion',
    status: 'completed',
    scheduledDate: '2026-10-19',
  });
  expect(backup.data.tasks[0]?.completedAt).toBeDefined();
  await other.close();
});

const cases = [
  {
    name: 'goal overview creation',
    route: 'goals',
    action: 'Create goal',
    dialog: 'Create goal',
    save: 'Create goal',
  },
  {
    name: 'project overview creation',
    route: 'projects',
    action: 'Create project',
    dialog: 'Create project',
    save: 'Create project',
  },
  {
    name: 'goal editing',
    route: 'goal',
    action: 'Edit goal',
    dialog: 'Edit goal',
    save: 'Save changes',
  },
  {
    name: 'supporting project creation',
    route: 'goal',
    action: 'Create project',
    dialog: 'Create project',
    save: 'Create project',
  },
  {
    name: 'project editing',
    route: 'project',
    action: 'Edit project',
    dialog: 'Edit project',
    save: 'Save changes',
  },
  {
    name: 'project task creation',
    route: 'project',
    action: 'Add task',
    dialog: 'Add task',
    save: 'Add task',
  },
  {
    name: 'project association',
    route: 'goal',
    action: 'Associate existing project',
    dialog: 'Associate existing project',
    save: 'Associate project',
    option: 'Synthetic audit project',
  },
  {
    name: 'task association',
    route: 'project',
    action: 'Associate existing task',
    dialog: 'Associate existing task',
    save: 'Associate task',
    option: 'Synthetic audit task',
  },
];

for (const scenario of cases) {
  test(`${scenario.name} keeps its draft and choices through failed background reads`, async ({
    page,
    context,
  }) => {
    const goal = await createGoalThroughUI(page, 'Synthetic audit goal');
    const project = await createProjectThroughUI(
      page,
      'Synthetic audit project',
    );
    await page.goto('/#/today');
    await addTodayTask(page, 'Synthetic audit task');
    await expect(page.locator('.task-row')).toHaveCount(1);
    await page.goto(
      scenario.route === 'goal'
        ? goal
        : scenario.route === 'project'
          ? project
          : `/#/${scenario.route}`,
    );
    await page
      .getByRole('button', { name: scenario.action, exact: true })
      .click();
    const editor = page.getByRole('dialog', {
      name: scenario.dialog,
      exact: true,
    });
    const draft = `Synthetic retained ${scenario.name}`;
    let selection = '';
    if (scenario.option) {
      selection =
        (await editor
          .getByRole('option')
          .filter({ hasText: scenario.option })
          .getAttribute('value')) ?? '';
      expect(selection).not.toBe('');
      await editor.getByRole('combobox').selectOption(selection);
    } else {
      await editor.getByLabel('Title', { exact: true }).fill(draft);
      await editor
        .getByLabel('Description', { exact: true })
        .fill('Synthetic retained recovery description');
    }
    await page.evaluate(() => {
      // Invoke the captured native method below with the actual object store as this.
      // eslint-disable-next-line @typescript-eslint/unbound-method
      const getAll = IDBObjectStore.prototype.getAll;
      window.addEventListener(
        'audit-restore-reads',
        () => {
          IDBObjectStore.prototype.getAll = getAll;
        },
        { once: true },
      );
      IDBObjectStore.prototype.getAll = function (...args) {
        if (this.name === 'projects')
          throw new DOMException(
            'Synthetic audit read failure',
            'UnknownError',
          );
        return getAll.apply(this, args);
      };
    });
    const other = await context.newPage();
    await createGoalThroughUI(other, 'Synthetic background invalidation');
    await expect(
      page
        .getByRole('alert', { includeHidden: true })
        .filter({ hasText: 'Goals, projects and tasks could not be loaded' })
        .first(),
    ).toBeAttached();
    await expect(editor).toBeVisible();
    if (scenario.option)
      await expect(editor.getByRole('combobox')).toHaveValue(selection);
    else {
      await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
        draft,
      );
      await expect(
        editor.getByLabel('Description', { exact: true }),
      ).toHaveValue('Synthetic retained recovery description');
    }
    await page.evaluate(() =>
      window.dispatchEvent(new Event('audit-restore-reads')),
    );
    await editor
      .getByRole('button', { name: scenario.save, exact: true })
      .click();
    await expect(editor).not.toBeVisible();
    const retry = page.getByRole('button', {
      name: 'Try loading again',
      exact: true,
    });
    // Saving can recover the live query between observing Retry and clicking it.
    // Require recovery whether the explicit retry or the data invalidation wins.
    await expect(async () => {
      if (await retry.isVisible()) await retry.click({ timeout: 1000 });
      await expect(page.getByRole('alert')).not.toBeVisible();
    }).toPass({ timeout: 10_000 });
    await page.reload();
    await expect(page.locator('main')).toContainText(scenario.option ?? draft);
    await other.close();
  });
}

for (const route of ['today', 'planner'] as const) {
  test(`appointment edits in ${route} survive midnight and preserve an external time change`, async ({
    page,
    context,
  }) => {
    await page.clock.install({ time: new Date('2026-10-25T22:59:50Z') });
    await page.goto(`/#/${route}`);
    if (route === 'today')
      await page.locator('.today-context > summary').click();
    await createEventThroughUI(
      page,
      'Synthetic midnight appointment',
      '2026-10-25',
      '09:00',
      '2026-10-25',
      '10:00',
    );
    const original = (await downloadBackup(page)).data.calendarEvents[0];
    expect(original).toBeDefined();
    await page.goto(`/#/${route}`);
    if (route === 'today')
      await page.locator('.today-context > summary').click();
    await openEventAction(page, 'Synthetic midnight appointment', 'Edit');
    const editor = page.getByRole('dialog', {
      name: 'Edit appointment',
      exact: true,
    });
    await editor
      .getByLabel('Title', { exact: true })
      .fill('Synthetic retained appointment edit');
    await editor
      .getByLabel('Description', { exact: true })
      .fill('Synthetic retained appointment description');
    await page.clock.fastForward(11000);
    if (route === 'today')
      await expect(page.getByLabel('Plan for', { exact: true })).toHaveValue(
        '2026-10-26',
      );
    else
      await expect(
        page.getByRole('heading', {
          name: '26 Oct – 1 Nov 2026',
          exact: true,
        }),
      ).toBeVisible();
    await expect(page.locator('.event-row')).toHaveCount(0);
    await expect(editor).toBeVisible();
    await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
      'Synthetic retained appointment edit',
    );

    await page.evaluate(() => {
      // Preserve the native receiver when restoring unrelated task reads.
      // eslint-disable-next-line @typescript-eslint/unbound-method
      const getAll = IDBObjectStore.prototype.getAll;
      window.addEventListener(
        'audit-restore-task-reads',
        () => {
          IDBObjectStore.prototype.getAll = getAll;
        },
        { once: true },
      );
      IDBObjectStore.prototype.getAll = function (...args) {
        if (this.name === 'tasks')
          throw new DOMException('Synthetic task read failure', 'UnknownError');
        return getAll.apply(this, args);
      };
    });
    const other = await context.newPage();
    await other.clock.install({ time: new Date('2026-10-26T10:00:00Z') });
    await other.goto('/#/today');
    await addTodayTask(other, 'Synthetic task query invalidation');
    await expect(
      page
        .getByRole('alert', { includeHidden: true })
        .filter({ hasText: 'daily plan could not be loaded' }),
    ).toBeAttached();
    await expect(editor).toBeVisible();
    await page.evaluate(() =>
      window.dispatchEvent(new Event('audit-restore-task-reads')),
    );
    await other.goto('/#/planner');
    await other
      .getByRole('button', { name: 'Choose date', exact: true })
      .click();
    await other
      .getByLabel('Week containing', { exact: true })
      .fill('2026-10-25');
    await openEventAction(other, 'Synthetic midnight appointment', 'Edit');
    const otherEditor = other.getByRole('dialog', {
      name: 'Edit appointment',
      exact: true,
    });
    await otherEditor
      .getByLabel('Start date', { exact: true })
      .fill('2026-10-27');
    await otherEditor.getByLabel('Start time', { exact: true }).fill('11:00');
    await otherEditor.getByLabel('End time', { exact: true }).fill('12:00');
    await otherEditor
      .getByRole('button', { name: 'Save changes', exact: true })
      .click();
    await expect(otherEditor).not.toBeVisible();
    await expect(editor).toBeVisible();
    await expect(
      editor.getByRole('textbox', { name: 'Description', exact: true }),
    ).toHaveValue('Synthetic retained appointment description');
    await editor
      .getByRole('button', { name: 'Save changes', exact: true })
      .click();
    await expect(editor).not.toBeVisible();
    const saved = (await downloadBackup(page)).data.calendarEvents[0];
    expect(saved).toMatchObject({
      id: original?.id,
      title: 'Synthetic retained appointment edit',
      description: 'Synthetic retained appointment description',
      startsAt: '2026-10-27T10:00:00.000Z',
      endsAt: '2026-10-27T11:00:00.000Z',
      timeZone: 'Europe/Rome',
    });
    await page.reload();
    expect((await downloadBackup(page)).data.calendarEvents[0]).toEqual(saved);
    await other.close();
  });
}
