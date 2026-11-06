import { expect, test, failStoreAdds } from './fixtures';
import {
  addProjectTask,
  createGoalThroughUI,
  createProjectThroughUI,
} from './direction-helpers';
import { downloadBackup } from './event-helpers';

test('failed task project edits retain the selection and focus a truthful form error before retry', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await createProjectThroughUI(page, 'Synthetic task-editor project');
  await addProjectTask(page, 'Synthetic task-editor activity', '2026-10-19');
  await page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      if (
        this.name === 'tasks' &&
        sessionStorage.getItem('orbit.test-task-project-error') === 'yes'
      )
        throw new DOMException(
          'Synthetic task association failure',
          'QuotaExceededError',
        );
      return put.call(this, value, key);
    };
  });
  await page.reload();
  await page.evaluate(() =>
    sessionStorage.setItem('orbit.test-task-project-error', 'yes'),
  );
  await page
    .getByLabel('Actions for Synthetic task-editor activity', { exact: true })
    .click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit task' });
  await editor.getByLabel('Project', { exact: true }).selectOption('');
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await expect(editor.getByRole('alert')).toContainText(
    'previous record is unchanged',
  );
  await expect(editor.getByRole('alert')).toBeFocused();
  await expect(editor.getByLabel('Title', { exact: true })).toHaveAttribute(
    'aria-invalid',
    'false',
  );
  await expect(editor.getByLabel('Project', { exact: true })).toHaveValue('');
  await expect(page.locator('.task-row')).toHaveCount(1);
  await page.evaluate(() =>
    sessionStorage.removeItem('orbit.test-task-project-error'),
  );
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await expect(editor).not.toBeVisible();
  await expect(page.locator('.task-row')).toHaveCount(0);
  const backup = await downloadBackup(page);
  expect(backup.data.tasks).toHaveLength(1);
  expect(backup.data.tasks[0]?.projectId).toBeUndefined();
  expect(backup.data.tasks[0]?.scheduledDate).toBe('2026-10-19');
});

test('failed goal and independent project creation retain drafts and never report success', async ({
  page,
}) => {
  await failStoreAdds(page, 'goals');
  await failStoreAdds(page, 'projects');
  await page.goto('/#/goals');
  await page.getByRole('button', { name: 'Create goal', exact: true }).click();
  let editor = page.getByRole('dialog', { name: 'Create goal', exact: true });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic retained goal');
  await editor
    .getByRole('button', { name: 'Create goal', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText('could not be saved');
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic retained goal',
  );
  await expect(editor.getByRole('alert')).toBeFocused();
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
  await editor.getByRole('button', { name: 'Discard changes' }).click();
  await expect(page.getByRole('status')).toHaveCount(0);
  await page.goto('/#/projects');
  await page
    .getByRole('button', { name: 'Create project', exact: true })
    .click();
  editor = page.getByRole('dialog', { name: 'Create project', exact: true });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic retained project');
  await editor
    .getByRole('button', { name: 'Create project', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText('could not be saved');
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic retained project',
  );
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
  await editor.getByRole('button', { name: 'Discard changes' }).click();
  const backup = await downloadBackup(page);
  expect(backup.data.goals).toEqual([]);
  expect(backup.data.projects).toEqual([]);
});

test('failed status/edit/deletion operations preserve consistent linked work and can retry successfully', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  const goal = await createGoalThroughUI(
    page,
    'Synthetic failure-safe direction',
  );
  const project = await createProjectThroughUI(
    page,
    'Synthetic failure-safe work',
    { underGoal: true },
  );
  await addProjectTask(page, 'Synthetic failure-safe activity', '2026-10-19');
  await page.goto('/#/today');
  await page
    .getByRole('button', {
      name: 'Add Synthetic failure-safe activity to favourites',
      exact: true,
    })
    .click();
  const original = await downloadBackup(page);
  await page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const put = IDBObjectStore.prototype.put;
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const remove = IDBObjectStore.prototype.delete;
    IDBObjectStore.prototype.put = function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      if (
        sessionStorage.getItem('orbit.test-fail-direction') ===
        `${this.name}:put`
      )
        throw new DOMException('Synthetic write failure', 'QuotaExceededError');
      return put.call(this, value, key);
    };
    IDBObjectStore.prototype.delete = function (
      this: IDBObjectStore,
      key: IDBValidKey | IDBKeyRange,
    ) {
      if (
        sessionStorage.getItem('orbit.test-fail-direction') ===
        `${this.name}:delete`
      )
        throw new DOMException('Synthetic deletion failure', 'UnknownError');
      return remove.call(this, key);
    };
  });
  await page.goto(goal);
  await page.reload();
  await page.evaluate(() =>
    sessionStorage.setItem('orbit.test-fail-direction', 'goals:put'),
  );
  await page
    .getByRole('button', { name: 'Mark achieved', exact: true })
    .click();
  await expect(page.getByRole('alert')).toContainText(
    'status could not be saved',
  );
  await expect(page.locator('.page-description')).toHaveText('Active');
  await page.getByRole('button', { name: 'Edit goal', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit goal' });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic retried direction');
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await expect(editor.getByRole('alert')).toContainText(
    'previous details are unchanged',
  );
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic retried direction',
  );
  await page.evaluate(() =>
    sessionStorage.removeItem('orbit.test-fail-direction'),
  );
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await expect(editor).not.toBeVisible();
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(page.locator('.page-description')).toHaveText('Archived');
  const beforeGoalDeletion = await downloadBackup(page);
  await page.goto(goal);
  await page.evaluate(() =>
    sessionStorage.setItem('orbit.test-fail-direction', 'goals:delete'),
  );
  await page
    .getByRole('button', { name: 'Delete goal permanently', exact: true })
    .click();
  const deletion = page.getByRole('dialog', {
    name: 'Delete goal permanently?',
  });
  await deletion
    .getByRole('button', { name: 'Delete goal', exact: true })
    .click();
  await expect(deletion.getByRole('alert')).toContainText(
    'associations are unchanged',
  );
  await deletion.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect((await downloadBackup(page)).data).toEqual(beforeGoalDeletion.data);
  await page.goto(goal);
  await page.evaluate(() =>
    sessionStorage.removeItem('orbit.test-fail-direction'),
  );
  await page
    .getByRole('button', { name: 'Delete goal permanently', exact: true })
    .click();
  await deletion
    .getByRole('button', { name: 'Delete goal', exact: true })
    .click();
  await expect(page).toHaveURL(/#\/goals$/);
  await page.goto(project);
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(page.locator('.page-description')).toHaveText('Archived');
  const beforeProjectDeletion = await downloadBackup(page);
  await page.goto(project);
  await page.evaluate(() =>
    sessionStorage.setItem('orbit.test-fail-direction', 'projects:delete'),
  );
  await page
    .getByRole('button', { name: 'Delete project permanently', exact: true })
    .click();
  const remove = page.getByRole('dialog', {
    name: 'Delete project permanently?',
  });
  await remove
    .getByRole('button', { name: 'Delete project', exact: true })
    .click();
  await expect(remove.getByRole('alert')).toContainText(
    'associations are unchanged',
  );
  await remove.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect((await downloadBackup(page)).data).toEqual(beforeProjectDeletion.data);
  await page.goto(project);
  await page.evaluate(() =>
    sessionStorage.removeItem('orbit.test-fail-direction'),
  );
  await page
    .getByRole('button', { name: 'Delete project permanently', exact: true })
    .click();
  await remove
    .getByRole('button', { name: 'Delete project', exact: true })
    .click();
  await expect(page).toHaveURL(/#\/projects$/);
  const final = await downloadBackup(page);
  expect(final.data.dailyPlans).toEqual(original.data.dailyPlans);
  expect(final.data.tasks[0]?.projectId).toBeUndefined();
  expect(final.data.tasks[0]?.id).toBe(original.data.tasks[0]?.id);
});

test('mobile goals, supporting projects and shared tasks work offline after loading and persist on reload', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await createGoalThroughUI(page, 'Synthetic offline direction');
  await context.setOffline(true);
  await createProjectThroughUI(page, 'Synthetic offline project', {
    underGoal: true,
  });
  await addProjectTask(page, 'Synthetic offline project task');
  await page
    .getByRole('link', { name: 'Synthetic offline direction', exact: true })
    .click();
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(page.locator('.page-description')).toHaveText('Archived');
  await page
    .getByRole('button', { name: 'Restore as active', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Open navigation', exact: true })
    .click();
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Today', exact: true })
    .click();
  await page.getByRole('combobox', { name: 'Task views' }).selectOption('all');
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic offline project task',
      exact: true,
    })
    .click();
  await page
    .getByRole('combobox', { name: 'Task views' })
    .selectOption('completed');
  await page
    .getByRole('link', {
      name: 'Project: Synthetic offline project',
      exact: true,
    })
    .click();
  await expect(page.locator('.direction-progress')).toHaveText(
    '1 of 1 non-cancelled tasks completed.',
  );
  await expect(page.locator('.page-description')).toHaveText('Active');
  await context.setOffline(false);
  await page.reload();
  await expect(page.locator('.direction-progress')).toHaveText(
    '1 of 1 non-cancelled tasks completed.',
  );
});
