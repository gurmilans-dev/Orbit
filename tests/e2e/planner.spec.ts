import { expect, test } from './fixtures';
import { createHabitThroughUI } from './habit-helpers';
import { downloadBackup } from './event-helpers';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
});

test('enlarged narrow Planner keeps keyboard day navigation and creation usable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/#/planner');
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  const sunday = page.getByRole('button', {
    name: /^Sunday,?\s+25\s+October\s+2026$/,
    exact: true,
  });
  await sunday.focus();
  await expect(sunday).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  const day = page.getByRole('region', {
    name: /^Sunday,?\s+25\s+October\s+2026$/,
    exact: true,
  });
  await expect(day).toBeFocused();
  await page.getByRole('button', { name: 'Add task', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Add task', exact: true });
  await expect(
    editor.getByLabel('Scheduled date', { exact: true }),
  ).toHaveValue('2026-10-25');
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByLabel('Week containing', { exact: true })).toHaveValue(
    '2026-10-25',
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
});

test('day actions create on that date, preserve records and restore editor focus on mobile', async ({
  page,
}) => {
  await page.goto('/#/planner');
  await page.getByRole('button', { name: 'Agenda', exact: true }).click();
  const friday = page.getByRole('region', {
    name: /^Friday,?\s+23\s+October\s+2026$/,
    exact: true,
  });
  await friday
    .getByRole('button', {
      name: 'Add task for Friday 23 October',
      exact: true,
    })
    .click();
  const task = page.getByRole('dialog', { name: 'Add task', exact: true });
  await expect(task.getByLabel('Scheduled date', { exact: true })).toHaveValue(
    '2026-10-23',
  );
  await task.getByLabel('Title', { exact: true }).fill('Synthetic Friday task');
  await task.getByRole('button', { name: 'Add task', exact: true }).click();
  await expect(task).not.toBeVisible();
  await expect(
    friday.getByText('Synthetic Friday task', { exact: true }),
  ).toBeVisible();
  const dayButton = page.getByRole('button', {
    name: /^Friday,?\s+23\s+October\s+2026$/,
    exact: true,
  });
  await expect(dayButton).toHaveAttribute(
    'aria-description',
    '0 appointments, 1 open task',
  );
  await friday
    .getByRole('button', {
      name: 'Add appointment for Friday 23 October',
      exact: true,
    })
    .click();
  const event = page.getByRole('dialog', {
    name: 'Add appointment',
    exact: true,
  });
  await expect(event.getByLabel('Start date', { exact: true })).toHaveValue(
    '2026-10-23',
  );
  await expect(event.getByLabel('End date', { exact: true })).toHaveCount(0);
  await event
    .getByLabel('Title', { exact: true })
    .fill('Synthetic Friday appointment');
  await event.getByLabel('Start time', { exact: true }).fill('14:00');
  await event.getByLabel('End time', { exact: true }).fill('15:00');
  await event
    .getByRole('button', { name: 'Add appointment', exact: true })
    .click();
  await expect(event).not.toBeVisible();
  await expect(dayButton).toHaveAttribute(
    'aria-description',
    '1 appointment, 1 open task',
  );
  await page.reload();
  const data = (await downloadBackup(page)).data;
  expect(data.tasks).toHaveLength(1);
  expect(data.tasks[0]).toMatchObject({
    title: 'Synthetic Friday task',
    scheduledDate: '2026-10-23',
  });
  expect(data.calendarEvents).toHaveLength(1);
  expect(data.calendarEvents[0]).toMatchObject({
    title: 'Synthetic Friday appointment',
    startsAt: '2026-10-23T12:00:00.000Z',
  });
  await page.goto('/#/planner');
  await page.setViewportSize({ width: 375, height: 812 });
  await dayButton.click();
  const counts = friday.locator('.planner-day-counts');
  await expect(counts).toBeVisible();
  await expect(counts).toContainText('1 appointment');
  await expect(counts).toContainText('1 open task');
  await expect(friday.locator('.planner-day-add')).not.toBeVisible();
  await friday
    .getByRole('checkbox', {
      name: 'Complete Synthetic Friday task',
      exact: true,
    })
    .click();
  await expect(counts).toContainText('0 open tasks');
  const addAppointment = page.getByRole('button', {
    name: 'Add appointment',
    exact: true,
  });
  await addAppointment.click();
  await expect(event.getByLabel('Start date', { exact: true })).toHaveValue(
    '2026-10-23',
  );
  await event.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(addAppointment).toBeFocused();
  const next = page.getByRole('button', { name: 'Next week', exact: true });
  await next.focus();
  await page.keyboard.press('Enter');
  const monday = page.getByRole('region', {
    name: /^Monday,?\s+26\s+October\s+2026$/,
    exact: true,
  });
  await expect(monday.locator('.planner-day-counts')).toContainText(
    '0 appointments',
  );
  await expect(monday.locator('.planner-day-counts')).toContainText(
    '0 open tasks',
  );
  const add = page.getByRole('button', {
    name: 'Add task',
    exact: true,
  });
  await add.focus();
  await page.keyboard.press('Enter');
  await expect(task.getByLabel('Scheduled date', { exact: true })).toHaveValue(
    '2026-10-26',
  );
  await task.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(add).toBeFocused();
  await expect(monday).toBeVisible();
});

test('Monday-based week navigation crosses years and returns to the current week', async ({
  page,
}) => {
  await page.goto('/#/planner');
  await expect(
    page.getByRole('heading', {
      name: '19 Oct – 25 Oct 2026',
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator('.planner-day')).toHaveCount(7);
  await expect(
    page.getByRole('button', {
      name: /^Monday,?\s+19\s+October\s+2026$/,
      exact: true,
    }),
  ).toHaveAttribute('aria-current', 'date');
  await page.getByRole('button', { name: 'Choose date', exact: true }).click();
  await page.getByLabel('Week containing', { exact: true }).fill('2026-12-30');
  await expect(
    page.getByRole('heading', {
      name: '28 Dec 2026 – 3 Jan 2027',
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Next week', exact: true }).click();
  await expect(
    page.getByRole('heading', {
      name: '4 Jan – 10 Jan 2027',
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Previous week', exact: true })
    .click();
  await expect(
    page.getByRole('heading', {
      name: '28 Dec 2026 – 3 Jan 2027',
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Current week', exact: true }).click();
  await expect(
    page.getByRole('heading', {
      name: '19 Oct – 25 Oct 2026',
      exact: true,
    }),
  ).toBeVisible();
});

test('Planner task scheduling, favourite preservation and unscheduling share persistent records', async ({
  page,
}) => {
  await page.goto('/#/planner');
  await expect(
    page
      .locator('.planner-workspace [role="status"]')
      .filter({ hasText: /Loading/ }),
  ).toHaveCount(0);
  const selectedDay = page.getByRole('button', {
    name: /^Tuesday,?\s+20\s+October\s+2026$/,
    exact: true,
  });
  await selectedDay.click();
  await expect(selectedDay).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Week containing', { exact: true })).toHaveValue(
    '2026-10-20',
  );
  await page.getByRole('button', { name: 'Add task', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Add task', exact: true });
  await expect(form.getByLabel('Scheduled date', { exact: true })).toHaveValue(
    '2026-10-20',
  );
  await form
    .getByLabel('Title', { exact: true })
    .fill('Synthetic planner activity');
  await form.getByLabel('Due date', { exact: true }).fill('2026-10-25');
  await form.getByLabel('Priority', { exact: true }).selectOption('high');
  await form.getByRole('button', { name: 'Add task', exact: true }).click();
  const tuesday = page.getByRole('region', {
    name: /^Tuesday,?\s+20\s+October\s+2026$/,
    exact: true,
  });
  await expect(
    tuesday.getByText('Synthetic planner activity', { exact: true }),
  ).toBeVisible();
  const id = await tuesday.locator('.task-row').getAttribute('data-task-id');
  await tuesday
    .getByRole('button', {
      name: 'Add Synthetic planner activity to favourites',
      exact: true,
    })
    .click();
  await expect(
    tuesday.getByRole('button', {
      name: 'Remove Synthetic planner activity from favourites',
      exact: true,
    }),
  ).toHaveAttribute('aria-pressed', 'true');
  await tuesday
    .getByLabel('Actions for Synthetic planner activity', { exact: true })
    .click();
  await tuesday
    .getByRole('button', { name: 'Reschedule', exact: true })
    .click();
  const edit = page.getByRole('dialog', { name: 'Edit task', exact: true });
  await edit.getByLabel('Scheduled date', { exact: true }).fill('2026-10-21');
  await edit.getByRole('button', { name: 'Save changes', exact: true }).click();
  const wednesday = page.getByRole('region', {
    name: /^Wednesday,?\s+21\s+October\s+2026$/,
    exact: true,
  });
  await expect(tuesday.locator('.task-row')).toHaveCount(0);
  await expect(wednesday.locator('.task-row')).toHaveAttribute(
    'data-task-id',
    id ?? 'missing',
  );
  await expect(
    wednesday.getByText('Due 25 Oct 2026', { exact: true }),
  ).toBeVisible();
  await expect(
    wednesday.getByRole('button', {
      name: 'Remove Synthetic planner activity from favourites',
      exact: true,
    }),
  ).toBeEnabled();
  await page.reload();
  await expect(
    wednesday.getByText('Synthetic planner activity', { exact: true }),
  ).toBeVisible();
  await wednesday
    .getByLabel('Actions for Synthetic planner activity', { exact: true })
    .click();
  await wednesday
    .getByRole('button', { name: 'Reschedule', exact: true })
    .click();
  await edit.getByLabel('Scheduled date', { exact: true }).fill('');
  await edit.getByRole('button', { name: 'Save changes', exact: true }).click();
  const unscheduled = page.locator('.planner-unscheduled');
  await expect(
    unscheduled.getByText('Synthetic planner activity', { exact: true }),
  ).toBeVisible();
  await unscheduled
    .getByRole('checkbox', {
      name: 'Complete Synthetic planner activity',
      exact: true,
    })
    .click();
  await expect(
    unscheduled.getByRole('checkbox', {
      name: 'Reopen Synthetic planner activity',
      exact: true,
    }),
  ).toBeChecked();
  await unscheduled
    .getByRole('checkbox', {
      name: 'Reopen Synthetic planner activity',
      exact: true,
    })
    .click();
  await expect(
    unscheduled.getByRole('checkbox', {
      name: 'Complete Synthetic planner activity',
      exact: true,
    }),
  ).not.toBeChecked();
  await page.reload();
  const disclosure = unscheduled.locator(':scope > summary');
  await disclosure.click();
  await expect(unscheduled).toHaveAttribute('open', '');
  await expect(
    unscheduled.getByText('Synthetic planner activity', { exact: true }),
  ).toBeVisible();
  await disclosure.press('Space');
  await expect(unscheduled).not.toHaveAttribute('open');
  await disclosure.press('Enter');
  await expect(unscheduled).toHaveAttribute('open', '');
  await expect(unscheduled.locator('.task-row')).toHaveAttribute(
    'data-task-id',
    id ?? 'missing',
  );
  await expect(page.locator('.planner-day .task-row')).toHaveCount(0);
  await unscheduled
    .getByLabel('Actions for Synthetic planner activity', { exact: true })
    .click();
  await unscheduled
    .getByRole('button', { name: 'Reschedule', exact: true })
    .click();
  await edit.getByLabel('Scheduled date', { exact: true }).fill('2026-10-19');
  await edit.getByRole('button', { name: 'Save changes', exact: true }).click();
  await page.goto('/#/today');
  await page.locator('.today-context > summary').click();
  await expect(
    page.getByText('Synthetic planner activity', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', {
      name: 'Remove Synthetic planner activity from favourites',
      exact: true,
    }),
  ).toBeEnabled();
});

test('habit indicators follow schedules and flexible goals appear once without producing tasks', async ({
  page,
}) => {
  await createHabitThroughUI(page, 'Synthetic daily planner ritual');
  await createHabitThroughUI(page, 'Synthetic Tuesday routine', {
    kind: 'specific_weekdays',
    days: [2],
  });
  await createHabitThroughUI(page, 'Synthetic flexible walks', {
    kind: 'weekly_target',
    target: 4,
  });
  await page.goto('/#/planner');
  await expect(
    page
      .getByRole('region', {
        name: /^Monday,?\s+19\s+October\s+2026$/,
        exact: true,
      })
      .getByText('Synthetic Tuesday routine', { exact: true }),
  ).not.toBeVisible();
  await expect(
    page
      .getByRole('region', {
        name: /^Tuesday,?\s+20\s+October\s+2026$/,
        exact: true,
      })
      .getByText('Synthetic Tuesday routine', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Synthetic flexible walks', { exact: true }),
  ).toHaveCount(1);
  await expect(page.locator('.task-row')).toHaveCount(0);
  await page.goto('/#/today');
  await page.locator('.today-context > summary').click();
  await page
    .getByRole('checkbox', {
      name: 'Complete Synthetic daily planner ritual for 19 Oct 2026',
      exact: true,
    })
    .click();
  await expect(
    page.getByRole('checkbox', {
      name: 'Undo Synthetic daily planner ritual for 19 Oct 2026',
      exact: true,
    }),
  ).toBeChecked();
  await page.goto('/#/planner');
  await expect(
    page
      .getByRole('region', {
        name: /^Monday,?\s+19\s+October\s+2026$/,
        exact: true,
      })
      .getByText('Completed', { exact: true }),
  ).toBeVisible();
});
