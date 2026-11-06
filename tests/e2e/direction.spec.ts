import { expect, test } from './fixtures';
import {
  addProjectTask,
  associateExisting,
  createGoalThroughUI,
  createProjectThroughUI,
} from './direction-helpers';
import { downloadBackup } from './event-helpers';
import { addTodayTask } from './task-helpers';

test('small independent goals persist, can be achieved manually, reopened and edited without compulsory hierarchy', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  await page.goto('/#/goals');
  await expect(
    page.getByText('No active goals yet.', { exact: false }),
  ).toBeVisible();
  const route = await createGoalThroughUI(
    page,
    'Synthetic small personal goal',
  );
  await expect(page.locator('.page-description')).toBeVisible();
  await expect(
    page.getByText('No supporting projects. This goal can stand alone.'),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Synthetic small personal goal',
    }),
  ).toBeFocused();
  await page
    .getByRole('button', { name: 'Mark achieved', exact: true })
    .click();
  await expect(page.locator('.page-description')).toHaveText('Achieved');
  await page.reload();
  await expect(page.locator('.page-description')).toHaveText('Achieved');
  await page.getByRole('link', { name: 'Back to Goals', exact: true }).click();
  await expect(
    page.getByRole('link', {
      name: 'Synthetic small personal goal',
      exact: true,
    }),
  ).not.toBeVisible();
  await page.getByRole('button', { name: 'Achieved', exact: true }).click();
  await page
    .getByRole('link', { name: 'Synthetic small personal goal', exact: true })
    .click();
  await page.getByRole('button', { name: 'Reopen', exact: true }).click();
  await expect(page.locator('.page-description')).toHaveText('Active');
  await page.getByRole('button', { name: 'Edit goal', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit goal', exact: true });
  await editor.getByLabel('Title', { exact: true }).fill('   ');
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await expect(editor.getByRole('alert')).toContainText('Enter a title');
  await expect(editor.getByRole('alert')).toBeFocused();
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic long-term direction');
  await editor.getByLabel('Time horizon').selectOption('long-term');
  await editor.getByLabel('Target date').fill('2024-02-29');
  await editor
    .getByLabel('Description')
    .fill('An intention with a flexible timeframe.');
  await page.keyboard.press('Escape');
  await editor.getByRole('button', { name: 'Keep editing' }).click();
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await expect(editor).not.toBeVisible();
  await page.reload();
  await expect(
    page.getByText('Long-term · Target 29 Feb 2024', { exact: true }),
  ).toBeVisible();
  await expect(page.locator('.page-description')).toHaveText('Active');
  const goal = (await downloadBackup(page)).data.goals[0];
  expect(goal).toMatchObject({
    title: 'Synthetic long-term direction',
    targetDate: '2024-02-29',
    horizon: 'long-term',
    status: 'active',
  });
  expect(goal?.id).toBe(route.split('/').at(-1));
  await page.goto(route);
  await page.getByRole('button', { name: 'Edit goal', exact: true }).click();
  await editor.getByLabel('Time horizon').selectOption('');
  await editor.getByLabel('Target date').fill('');
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await expect(
    page.getByText('No time horizon · No target date', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.locator('.page-description')).toHaveText('Paused');
  await page.getByRole('link', { name: 'Back to Goals', exact: true }).click();
  await page
    .getByRole('link', { name: 'Synthetic long-term direction', exact: true })
    .click();
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await expect(page.locator('.page-description')).toHaveText('Active');
});

test('project tasks share identity, scheduling, favourites, progress and navigation across Today and Planner', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  const goalRoute = await createGoalThroughUI(
    page,
    'Synthetic meaningful direction',
  );
  const projectRoute = await createProjectThroughUI(
    page,
    'Synthetic supporting work',
    { underGoal: true },
  );
  await expect(page.locator('.direction-parent')).toContainText(
    'Synthetic meaningful direction',
  );
  await addProjectTask(page, 'Synthetic independent project activity');
  await expect(page.locator('.task-row')).toContainText('Unscheduled');
  const before = await downloadBackup(page);
  const task = before.data.tasks[0];
  const project = before.data.projects[0];
  expect(task?.projectId).toBe(project?.id);
  expect(task?.scheduledDate).toBeUndefined();
  await page.goto(projectRoute);
  await page
    .getByLabel('Actions for Synthetic independent project activity', {
      exact: true,
    })
    .click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit task', exact: true });
  await editor.getByLabel('Scheduled date', { exact: true }).fill('2026-10-19');
  await editor.getByLabel('Due date', { exact: true }).fill('2026-10-25');
  await editor.getByLabel('Priority', { exact: true }).selectOption('high');
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await page.goto('/#/today');
  await expect(
    page.getByRole('link', {
      name: 'Project: Synthetic supporting work',
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole('button', {
      name: 'Add Synthetic independent project activity to favourites',
      exact: true,
    })
    .click();
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic independent project activity',
      exact: true,
    })
    .click();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await page
    .getByRole('link', {
      name: 'Project: Synthetic supporting work',
      exact: true,
    })
    .click();
  await expect(page.locator('.direction-progress')).toHaveText(
    '1 of 1 non-cancelled tasks completed.',
  );
  await expect(page.locator('.page-description')).toHaveText('Active');
  await addProjectTask(page, 'Synthetic unfinished work');
  await page
    .getByRole('button', { name: 'Mark completed', exact: true })
    .click();
  await expect(page.locator('.page-description')).toHaveText('Completed');
  await expect(
    page.getByRole('checkbox', {
      name: 'Complete Synthetic unfinished work',
      exact: true,
    }),
  ).not.toBeChecked();
  await page
    .getByRole('link', { name: 'Back to Projects', exact: true })
    .click();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await page
    .getByRole('link', { name: 'Synthetic supporting work', exact: true })
    .click();
  await expect(page.locator('.page-description')).toHaveText('Completed');

  await page.goto(goalRoute);
  await expect(page.locator('.page-description')).toHaveText('Active');
  await page
    .getByRole('button', { name: 'Mark achieved', exact: true })
    .click();
  await expect(
    page.getByText('Synthetic unfinished work', { exact: true }),
  ).toBeVisible();
  await page.goto('/#/planner');
  await page
    .locator('.planner-day .task-group > summary')
    .filter({ hasText: 'Completed' })
    .click();
  await page
    .getByLabel('Actions for Synthetic independent project activity', {
      exact: true,
    })
    .click();
  await page.getByRole('button', { name: 'Reschedule', exact: true }).click();
  await editor.getByLabel('Scheduled date', { exact: true }).fill('2026-10-20');
  await editor.getByRole('button', { name: 'Save changes' }).click();
  const after = await downloadBackup(page);
  expect(after.data.tasks.find((item) => item.id === task?.id)).toMatchObject({
    id: task?.id,
    projectId: project?.id,
    scheduledDate: '2026-10-20',
    dueDate: '2026-10-25',
    priority: 'high',
    status: 'completed',
  });
  expect(after.data.dailyPlans).toHaveLength(0);
  await page.goto(projectRoute);
  await page
    .getByRole('checkbox', {
      name: 'Reopen Synthetic independent project activity',
      exact: true,
    })
    .click();
  await expect(page.locator('.direction-progress')).toHaveText(
    '0 of 2 non-cancelled tasks completed.',
  );
  await page.getByRole('button', { name: 'Reopen', exact: true }).click();
  await expect(page.locator('.page-description')).toHaveText('Active');
});

test('existing projects and tasks move or detach without duplication and persist through reload', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  const first = await createGoalThroughUI(page, 'Synthetic first direction');
  const second = await createGoalThroughUI(page, 'Synthetic second direction');
  const project = await createProjectThroughUI(
    page,
    'Synthetic independent project',
  );
  await expect(page.locator('.direction-parent')).toHaveText(
    'Independent project',
  );

  await page
    .getByRole('link', { name: 'Back to Projects', exact: true })
    .click();
  await page.getByRole('button', { name: 'Independent', exact: true }).click();
  await page
    .getByRole('link', { name: 'Synthetic independent project', exact: true })
    .click();
  await page.goto('/#/today');
  await addTodayTask(page, 'Synthetic existing task');
  await page
    .getByRole('button', {
      name: 'Add Synthetic existing task to favourites',
      exact: true,
    })
    .click();
  const original = await downloadBackup(page);
  await page.goto(project);
  await associateExisting(page, 'task', 'Synthetic existing task');
  await page.goto(first);
  await associateExisting(page, 'project', 'Synthetic independent project');
  await page.reload();
  await expect(
    page.getByRole('link', {
      name: 'Synthetic independent project',
      exact: true,
    }),
  ).toBeVisible();
  await page.goto(second);
  await associateExisting(page, 'project', 'Synthetic independent project');
  await page.goto(first);
  await expect(
    page.getByRole('link', {
      name: 'Synthetic independent project',
      exact: true,
    }),
  ).not.toBeVisible();
  await page.goto(second);
  await page.reload();
  await expect(
    page.getByRole('link', {
      name: 'Synthetic independent project',
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole('button', {
      name: 'Remove Synthetic independent project from goal',
      exact: true,
    })
    .click();
  await page.goto(project);
  await expect(page.locator('.direction-parent')).toHaveText(
    'Independent project',
  );
  await page.getByRole('button', { name: 'Edit project', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit project' });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic revised project');
  const goalOption = await editor
    .getByLabel('Goal', { exact: true })
    .getByRole('option')
    .filter({ hasText: 'Synthetic first direction' })
    .getAttribute('value');
  if (!goalOption) throw new Error('Missing goal fixture');
  await editor.getByLabel('Goal', { exact: true }).selectOption(goalOption);
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await page
    .getByLabel('Actions for Synthetic existing task', { exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Remove from project', exact: true })
    .click();
  await expect(page.locator('.task-row')).toHaveCount(0);
  await page.goto('/#/today');
  await page
    .getByLabel('Actions for Synthetic existing task', { exact: true })
    .click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const taskEditor = page.getByRole('dialog', { name: 'Edit task' });
  await taskEditor
    .getByLabel('Project', { exact: true })
    .selectOption(project.split('/').at(-1) ?? '');
  await taskEditor.getByRole('button', { name: 'Save changes' }).click();
  await page.goto(project);
  await expect(page.locator('.task-row')).toHaveCount(1);
  await page
    .getByLabel('Actions for Synthetic existing task', { exact: true })
    .click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await taskEditor.getByLabel('Project', { exact: true }).selectOption('');
  await taskEditor.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.locator('.task-row')).toHaveCount(0);
  const final = await downloadBackup(page);
  expect(final.data.tasks).toHaveLength(1);
  expect(final.data.projects).toHaveLength(1);
  expect(final.data.tasks[0]?.id).toBe(original.data.tasks[0]?.id);
  expect(final.data.tasks[0]?.projectId).toBeUndefined();
  expect(final.data.dailyPlans).toEqual(original.data.dailyPlans);
  expect(final.data.projects[0]?.goalId).toBe(first.split('/').at(-1));
});

test('archiving preserves child work and confirmed parent deletion detaches without losing task state or priorities', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
  const goal = await createGoalThroughUI(page, 'Synthetic removable goal');
  const project = await createProjectThroughUI(
    page,
    'Synthetic surviving project',
    { underGoal: true },
  );
  await addProjectTask(
    page,
    'Synthetic surviving scheduled task',
    '2026-10-19',
  );
  await addProjectTask(page, 'Synthetic surviving unscheduled task');
  await page.goto('/#/today');
  await page
    .getByRole('button', {
      name: 'Add Synthetic surviving scheduled task to favourites',
      exact: true,
    })
    .click();
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic surviving scheduled task',
      exact: true,
    })
    .click();
  const original = await downloadBackup(page);
  await page.goto(goal);
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(page.locator('.page-description')).toHaveText('Archived');

  await page.getByRole('link', { name: 'Back to Goals', exact: true }).click();
  await page.getByRole('button', { name: 'Archived', exact: true }).click();
  await page
    .getByRole('link', { name: 'Synthetic removable goal', exact: true })
    .click();
  await page.goto(project);
  await expect(page.locator('.page-description')).toHaveText('Active');
  await expect(page.locator('.task-row')).toHaveCount(2);
  await page.goto(goal);
  await page
    .getByRole('button', { name: 'Restore as active', exact: true })
    .click();
  await expect(page.locator('.page-description')).toHaveText('Active');
  await page.goto(project);
  await page.getByRole('button', { name: 'Archive', exact: true }).click();

  await page
    .getByRole('link', { name: 'Back to Projects', exact: true })
    .click();
  await page.getByRole('button', { name: 'Archived', exact: true }).click();
  await page
    .getByRole('link', { name: 'Synthetic surviving project', exact: true })
    .click();
  await page.goto('/#/today');
  for (const view of ['Completed', 'All tasks']) {
    await page.getByRole('button', { name: view, exact: true }).click();
    await expect(
      page.getByRole('link', {
        name: 'Project: Synthetic surviving project · Archived',
        exact: true,
      }),
    ).toHaveCount(1);
  }
  await page.goto('/#/planner');
  await page
    .locator('.planner-day .task-group > summary')
    .filter({ hasText: 'Completed' })
    .click();
  await page.locator('.planner-unscheduled > summary').click();
  await expect(
    page.getByRole('link', {
      name: 'Project: Synthetic surviving project · Archived',
      exact: true,
    }),
  ).toHaveCount(2);
  await page.goto(project);
  await page
    .getByRole('button', { name: 'Restore as active', exact: true })
    .click();
  await page.goto(goal);
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await page
    .getByRole('button', { name: 'Delete goal permanently', exact: true })
    .click();
  const confirmation = page.getByRole('dialog', {
    name: 'Delete goal permanently?',
  });
  await expect(
    confirmation.getByRole('button', { name: 'Cancel', exact: true }),
  ).toBeFocused();
  await confirmation
    .getByRole('button', { name: 'Cancel', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Delete goal permanently', exact: true })
    .click();
  await confirmation
    .getByRole('button', { name: 'Delete goal', exact: true })
    .click();
  await expect(page).toHaveURL(/#\/goals$/);
  await page.goto(project);
  await expect(page.locator('.direction-parent')).toHaveText(
    'Independent project',
  );
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await page
    .getByRole('button', { name: 'Delete project permanently', exact: true })
    .click();
  const remove = page.getByRole('dialog', {
    name: 'Delete project permanently?',
  });
  await remove
    .getByRole('button', { name: 'Delete project', exact: true })
    .click();
  await expect(page).toHaveURL(/#\/projects$/);
  await page.reload();
  const final = await downloadBackup(page);
  expect(final.data.goals).toEqual([]);
  expect(final.data.projects).toEqual([]);
  expect(final.data.tasks).toHaveLength(2);
  expect(final.data.dailyPlans).toEqual(original.data.dailyPlans);
  for (const task of original.data.tasks) {
    const expected = { ...task };
    delete expected.projectId;
    const saved = final.data.tasks.find((item) => item.id === task.id);
    expect(saved?.projectId).toBeUndefined();
    expect({ ...saved, updatedAt: task.updatedAt }).toEqual(expected);
  }
});
