import { expect, test, failTaskWrites } from './fixtures';
import { downloadBackup } from './event-helpers';
import { addTodayTask, openTodayTaskDialog } from './task-helpers';

test('a stale completion intent preserves the recorded week until the task is explicitly reopened', async ({
  page,
}) => {
  const title = 'Synthetic shared completion audit';
  const original = '2026-10-18T19:00:00.000Z';
  await page.clock.setFixedTime(new Date(original));
  await page.goto('/#/today');
  await addTodayTask(page, title);
  const row = page.locator('.task-row').filter({ hasText: title });
  await expect(row).toBeVisible();
  // Model another writer completing the record while this client still sees Open.
  await page.evaluate(async (completedAt) => {
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('orbit');
      open.onerror = () =>
        reject(open.error ?? new Error('Synthetic audit open failed'));
      open.onsuccess = () => {
        const database = open.result;
        const transaction = database.transaction('tasks', 'readwrite');
        const store = transaction.objectStore('tasks');
        const read = store.getAll();
        read.onsuccess = () =>
          store.put({
            ...read.result[0],
            status: 'completed',
            completedAt,
            updatedAt: completedAt,
          });
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
        transaction.onerror = () =>
          reject(
            transaction.error ??
              new Error('Synthetic audit transaction failed'),
          );
      };
    });
  }, original);
  await page.clock.setFixedTime(new Date('2026-10-20T10:00:00Z'));
  await row
    .getByRole('checkbox', { name: `Complete ${title}`, exact: true })
    .click();
  await expect(row).toHaveAttribute('aria-busy', 'false');
  expect((await downloadBackup(page)).data.tasks[0]?.completedAt).toBe(
    original,
  );
  await page.goto('/#/review');
  await expect(
    page.getByRole('heading', { name: 'Completed tasks · 0', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Previous week', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Completed tasks · 1', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: title, exact: true }),
  ).toBeVisible();
  await page.goto('/#/today');
  await page.getByLabel('Plan for', { exact: true }).fill('2026-10-18');
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await page
    .getByRole('checkbox', { name: `Reopen ${title}`, exact: true })
    .click();
  await page.getByRole('button', { name: 'All tasks', exact: true }).click();
  await page
    .getByRole('checkbox', { name: `Complete ${title}`, exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Completed', exact: true }),
  ).toBeVisible();
  expect((await downloadBackup(page)).data.tasks[0]?.completedAt).toBe(
    '2026-10-20T10:00:00.000Z',
  );
  await page.goto('/#/review');
  await expect(
    page.getByRole('heading', { name: 'Completed tasks · 1', exact: true }),
  ).toBeVisible();
});

test('explicitly unscheduled tasks remain accessible for completion and reopening', async ({
  page,
}) => {
  await page.goto('/');
  await addTodayTask(page, 'Synthetic unscheduled activity', {
    scheduledDate: '',
  });
  await page.getByRole('button', { name: 'All tasks', exact: true }).click();
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic unscheduled activity',
      exact: true,
    })
    .click();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await expect(
    page.getByRole('checkbox', {
      name: 'Reopen Synthetic unscheduled activity',
      exact: true,
    }),
  ).toBeChecked();
  await page.reload();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await page
    .getByRole('checkbox', {
      name: 'Reopen Synthetic unscheduled activity',
      exact: true,
    })
    .click();
  await page.getByRole('button', { name: 'All tasks', exact: true }).click();
  await expect(
    page.getByRole('checkbox', {
      name: 'Complete Synthetic unscheduled activity',
      exact: true,
    }),
  ).not.toBeChecked();
  await page.reload();
  await page.getByRole('button', { name: 'All tasks', exact: true }).click();
  await expect(
    page.getByRole('checkbox', {
      name: 'Complete Synthetic unscheduled activity',
      exact: true,
    }),
  ).not.toBeChecked();
});

test('quick create persists a task through a page reload', async ({ page }) => {
  await page.goto('/');
  await addTodayTask(page, 'Synthetic daily task');
  await expect(
    page.getByText('Synthetic daily task', { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText('Synthetic daily task', { exact: true }),
  ).toBeVisible();
});

test('completion, reopening, editing and confirmed deletion survive reloads', async ({
  page,
}) => {
  await page.goto('/');
  await addTodayTask(page, 'Synthetic lifecycle task');
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic lifecycle task',
      exact: true,
    })
    .click();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await expect(
    page.getByRole('checkbox', {
      name: 'Reopen Synthetic lifecycle task',
      exact: true,
    }),
  ).toBeChecked();
  await page.reload();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await page
    .getByRole('checkbox', {
      name: 'Reopen Synthetic lifecycle task',
      exact: true,
    })
    .click();
  await page.getByRole('button', { name: 'All tasks', exact: true }).click();
  await expect(
    page.getByRole('checkbox', {
      name: 'Complete Synthetic lifecycle task',
      exact: true,
    }),
  ).not.toBeChecked();
  await page
    .getByLabel('Actions for Synthetic lifecycle task', { exact: true })
    .click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit task' });
  await editor.getByLabel('Title', { exact: true }).fill('  ');
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toHaveText('Enter a title');
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Edited synthetic task');
  await editor
    .getByLabel('Description', { exact: true })
    .fill('Synthetic details');
  await editor.getByLabel('Priority', { exact: true }).selectOption('high');
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await page.reload();
  await expect(
    page.getByText('Edited synthetic task', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Synthetic details', { exact: true }),
  ).toBeVisible();
  await page
    .getByLabel('Actions for Edited synthetic task', { exact: true })
    .click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  const confirmation = page.getByRole('dialog', { name: 'Delete task?' });
  await expect(
    confirmation.getByRole('button', { name: 'Cancel' }),
  ).toBeFocused();
  await confirmation.getByRole('button', { name: 'Cancel' }).click();
  await expect(
    page.getByText('Edited synthetic task', { exact: true }),
  ).toBeVisible();
  await page
    .getByLabel('Actions for Edited synthetic task', { exact: true })
    .click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await confirmation
    .getByRole('button', { name: 'Delete task', exact: true })
    .click();
  await expect(
    page.getByText('Edited synthetic task', { exact: true }),
  ).not.toBeVisible();
  await page.reload();
  await expect(
    page.getByText('Edited synthetic task', { exact: true }),
  ).not.toBeVisible();
});

test('a failed task write retains input and does not show success', async ({
  page,
}) => {
  await failTaskWrites(page);
  await page.goto('/');
  const dialog = await openTodayTaskDialog(page, 'Synthetic unsaved task');
  await dialog.getByRole('button', { name: 'Add task', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('could not be saved');
  await expect(dialog.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic unsaved task',
  );
  await expect(
    page.getByText('Task added.', { exact: true }),
  ).not.toBeVisible();
  await expect(page.locator('.task-row')).toHaveCount(0);
});

test('unlimited favourites persist across dates, completion and keyboard filtering', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.goto('/');
  for (const name of ['One', 'Two', 'Three', 'Four', 'Five']) {
    await addTodayTask(page, `Synthetic ${name}`);
    const star = page.getByRole('button', {
      name: `Add Synthetic ${name} to favourites`,
      exact: true,
    });
    await star.focus();
    await star.press('Space');
    await expect(
      page.getByRole('button', {
        name: `Remove Synthetic ${name} from favourites`,
        exact: true,
      }),
    ).toBeFocused();
  }
  await page.reload();
  await expect(
    page.locator('.favorite-toggle[aria-pressed="true"]'),
  ).toHaveCount(5);
  await page.getByLabel('Actions for Synthetic One', { exact: true }).click();
  await page.getByRole('button', { name: 'Reschedule', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit task' });
  await editor.getByLabel('Scheduled date', { exact: true }).fill('2026-10-20');
  await editor
    .getByLabel('Description', { exact: true })
    .fill('Synthetic search note');
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await expect(
    page.locator('.favorite-toggle[aria-pressed="true"]'),
  ).toHaveCount(4);
  await page.getByRole('button', { name: 'Favourites', exact: true }).click();
  await expect(page.locator('.task-row')).toHaveCount(5);
  await page.getByRole('searchbox').fill('search note');
  await expect(page.locator('.task-row')).toHaveCount(1);
  await page.getByRole('searchbox').fill('');
  const remove = page.getByRole('button', {
    name: 'Remove Synthetic Two from favourites',
    exact: true,
  });
  await remove.focus();
  await remove.press('Space');
  await expect(page.locator('.task-row')).toHaveCount(4);
  expect(
    await page.evaluate(() =>
      document.activeElement?.matches(
        'input[type="checkbox"], .task-view-filters button',
      ),
    ),
  ).toBe(true);
  await page
    .getByRole('checkbox', { name: 'Complete Synthetic One', exact: true })
    .click();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await expect(
    page.getByRole('button', {
      name: 'Remove Synthetic One from favourites',
      exact: true,
    }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page
    .getByRole('checkbox', { name: 'Reopen Synthetic One', exact: true })
    .click();
  await page.getByRole('button', { name: 'Favourites', exact: true }).click();
  await expect(page.getByText('Synthetic One', { exact: true })).toBeVisible();
  await page.getByLabel('Plan for', { exact: true }).fill('2026-10-20');
  await expect(
    page.locator('.favorite-toggle[aria-pressed="true"]'),
  ).toHaveCount(1);
  const backup = await downloadBackup(page);
  expect(backup.data.tasks.filter((task) => task.favorite)).toHaveLength(4);
  expect(backup.data.dailyPlans).toHaveLength(0);
});

test('overdue activities can move to today without changing their deadline', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.goto('/');
  await addTodayTask(page, 'Synthetic overdue activity', {
    scheduledDate: '2026-10-18',
    dueDate: '2026-10-25',
  });
  const overdue = page.getByRole('region', { name: 'Tasks' });
  await expect(
    overdue.getByText('Synthetic overdue activity', { exact: true }),
  ).toBeVisible();
  await overdue
    .getByLabel('Actions for Synthetic overdue activity', { exact: true })
    .click();
  await overdue
    .getByRole('button', { name: 'Move to today', exact: true })
    .click();
  await expect(
    overdue.getByRole('button', { name: 'Move to today', exact: true }),
  ).not.toBeVisible();
  await page.reload();
  const activities = page.getByRole('region', { name: 'Tasks' });
  await expect(
    activities.getByText('Synthetic overdue activity', { exact: true }),
  ).toBeVisible();
  await expect(
    activities.getByText('Due 25 Oct 2026', { exact: true }),
  ).toBeVisible();
});

test('tasks survive closing and reopening the application tab', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await addTodayTask(page, 'Synthetic reopened task');
  await expect(
    page.getByText('Synthetic reopened task', { exact: true }),
  ).toBeVisible();
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto('/');
  await expect(
    reopened.getByText('Synthetic reopened task', { exact: true }),
  ).toBeVisible();
});

test('mobile task and Inbox flows remain usable with touch-sized controls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto('/');
  await addTodayTask(page, 'Synthetic mobile activity');
  await page
    .getByRole('button', {
      name: 'Add Synthetic mobile activity to favourites',
      exact: true,
    })
    .click();
  await expect(
    page.getByRole('button', {
      name: 'Remove Synthetic mobile activity from favourites',
      exact: true,
    }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic mobile activity',
      exact: true,
    })
    .click();
  await page
    .getByRole('combobox', { name: 'Task views' })
    .selectOption('completed');
  await expect(
    page.getByRole('checkbox', {
      name: 'Reopen Synthetic mobile activity',
      exact: true,
    }),
  ).toBeChecked();
  await page.reload();
  await page
    .getByRole('combobox', { name: 'Task views' })
    .selectOption('completed');
  await page
    .getByRole('checkbox', {
      name: 'Reopen Synthetic mobile activity',
      exact: true,
    })
    .click();
  await page.getByRole('combobox', { name: 'Task views' }).selectOption('all');
  await page
    .getByLabel('Actions for Synthetic mobile activity', { exact: true })
    .click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit task' });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Edited synthetic mobile activity');
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await page
    .getByLabel('Actions for Edited synthetic mobile activity', { exact: true })
    .click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Delete task?' })
    .getByRole('button', { name: 'Delete task', exact: true })
    .click();
  await expect(
    page.getByText('Edited synthetic mobile activity', { exact: true }),
  ).not.toBeVisible();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Inbox', exact: true })
    .click();
  await page
    .getByRole('textbox', { name: 'Capture a thought' })
    .fill('Synthetic mobile capture');
  await page.getByRole('button', { name: 'Add to Inbox', exact: true }).click();
  await page
    .getByRole('button', { name: 'Convert to task', exact: true })
    .click();
  await page
    .getByRole('dialog', { name: 'Convert to task' })
    .getByRole('button', { name: 'Create task', exact: true })
    .click();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Today', exact: true })
    .click();
  await expect(
    page.getByText('Synthetic mobile capture', { exact: true }),
  ).toBeVisible();
});
