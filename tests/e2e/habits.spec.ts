import { expect, test, failStoreAdds } from './fixtures';
import {
  createHabitThroughUI,
  expandTodayContext,
  openHabitAction,
} from './habit-helpers';

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
});

test('mobile creation, history, Today completion and undo work while the loaded app is offline', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto('/#/today');
  await expandTodayContext(page);
  await expect(
    page.getByRole('region', { name: 'Daily Rituals' }),
  ).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Habits', exact: true })
    .click();
  await page.getByRole('button', { name: 'Create habit', exact: true }).click();
  const editor = page.getByRole('dialog', {
    name: 'Create habit',
    exact: true,
  });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic offline mobile ritual');
  await editor
    .getByLabel('Frequency', { exact: true })
    .selectOption('weekly_target');
  await editor
    .getByRole('spinbutton', { name: 'Days per week', exact: true })
    .fill('3');
  await editor
    .getByRole('button', { name: 'Create habit', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await openHabitAction(page, 'Synthetic offline mobile ritual', 'History');
  const history = page.getByRole('dialog', {
    name: 'History: Synthetic offline mobile ritual',
    exact: true,
  });
  await history
    .getByRole('checkbox', {
      name: 'Complete Synthetic offline mobile ritual for 18 Oct 2026',
      exact: true,
    })
    .click();
  await expect(
    history.getByRole('checkbox', {
      name: 'Undo Synthetic offline mobile ritual for 18 Oct 2026',
      exact: true,
    }),
  ).toBeChecked();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Today', exact: true })
    .click();
  await expandTodayContext(page);
  const rituals = page.getByRole('region', { name: 'Daily Rituals' });
  await rituals
    .getByRole('checkbox', {
      name: 'Complete Synthetic offline mobile ritual for 19 Oct 2026',
      exact: true,
    })
    .click();
  await expect(
    rituals.getByRole('checkbox', {
      name: 'Undo Synthetic offline mobile ritual for 19 Oct 2026',
      exact: true,
    }),
  ).toBeChecked();
  await rituals
    .getByRole('checkbox', {
      name: 'Undo Synthetic offline mobile ritual for 19 Oct 2026',
      exact: true,
    })
    .click();
  await expect(
    rituals.getByRole('checkbox', {
      name: 'Complete Synthetic offline mobile ritual for 19 Oct 2026',
      exact: true,
    }),
  ).not.toBeChecked();
  await context.setOffline(false);
  await page.reload();
  if (page.url().endsWith('/today')) await expandTodayContext(page);
  await expect(
    rituals.getByRole('checkbox', {
      name: 'Complete Synthetic offline mobile ritual for 19 Oct 2026',
      exact: true,
    }),
  ).not.toBeChecked();
});

test('ISO weekdays follow local days and update across Sunday midnight without reloading', async ({
  page,
}) => {
  await page.clock.setSystemTime(new Date('2026-10-25T23:59:50+01:00'));
  await createHabitThroughUI(page, 'Synthetic Monday ritual', {
    kind: 'specific_weekdays',
    days: [1],
  });
  await page.goto('/#/today');
  await expandTodayContext(page);
  const rituals = page.getByRole('region', { name: 'Daily Rituals' });
  await expect(
    rituals.getByText('Synthetic Monday ritual', { exact: true }),
  ).not.toBeVisible();
  await page.clock.fastForward(11_000);
  await expect(
    rituals.getByText('Synthetic Monday ritual', { exact: true }),
  ).toBeVisible();
  await expect(
    rituals.getByRole('checkbox', {
      name: 'Complete Synthetic Monday ritual for 26 Oct 2026',
      exact: true,
    }),
  ).toBeEnabled();
  await page.getByLabel('Plan for', { exact: true }).fill('10000-01-01');
  await expect(
    rituals.getByRole('checkbox', {
      name: 'Complete Synthetic Monday ritual for 26 Oct 2026',
      exact: true,
    }),
  ).toBeEnabled();
  await page.getByLabel('Plan for', { exact: true }).fill('2026-10-27');
  await expect(
    rituals.getByText('Synthetic Monday ritual', { exact: true }),
  ).not.toBeVisible();
  await page.getByLabel('Plan for', { exact: true }).fill('2026-11-02');
  await expect(
    rituals.getByRole('checkbox', {
      name: 'Complete Synthetic Monday ritual for 2 Nov 2026',
      exact: true,
    }),
  ).toBeDisabled();
});

test('weekly progress counts distinct history dates, permits exceeding a target and starts a new week without clearing history', async ({
  page,
}) => {
  await page.clock.setSystemTime(new Date('2026-10-25T10:00:00Z'));
  await createHabitThroughUI(page, 'Synthetic weekly walk', {
    kind: 'weekly_target',
    target: 2,
  });
  await openHabitAction(page, 'Synthetic weekly walk', 'History');
  const history = page.getByRole('dialog', {
    name: 'History: Synthetic weekly walk',
    exact: true,
  });
  for (const day of [19, 21, 25]) {
    await history
      .getByRole('checkbox', {
        name: `Complete Synthetic weekly walk for ${day} Oct 2026`,
        exact: true,
      })
      .click();
    await expect(
      history.getByRole('checkbox', {
        name: `Undo Synthetic weekly walk for ${day} Oct 2026`,
        exact: true,
      }),
    ).toBeChecked();
  }
  await expect(
    history.getByText('3 of 2 this week · Target reached', { exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.reload();
  if (page.url().endsWith('/today')) await expandTodayContext(page);
  await expect(
    page.getByText('3 of 2 this week · Target reached', { exact: true }),
  ).toBeVisible();
  await page.clock.setSystemTime(new Date('2026-10-26T10:00:00Z'));
  await page.reload();
  if (page.url().endsWith('/today')) await expandTodayContext(page);
  await expect(
    page.getByText('0 of 2 this week', { exact: true }),
  ).toBeVisible();
  await openHabitAction(page, 'Synthetic weekly walk', 'History');
  await expect(
    history.getByRole('checkbox', {
      name: 'Undo Synthetic weekly walk for 25 Oct 2026',
      exact: true,
    }),
  ).toBeChecked();
  await expect(
    history.getByRole('checkbox', { name: /27 Oct 2026/ }),
  ).toHaveCount(0);
});

test('archive, restore, schedule edits and confirmed deletion preserve history until permanent removal', async ({
  page,
}) => {
  await createHabitThroughUI(page, 'Synthetic archive ritual');
  await openHabitAction(page, 'Synthetic archive ritual', 'History');
  let history = page.getByRole('dialog', {
    name: 'History: Synthetic archive ritual',
    exact: true,
  });
  await history
    .getByRole('checkbox', {
      name: 'Complete Synthetic archive ritual for 18 Oct 2026',
      exact: true,
    })
    .click();
  await expect(
    history.getByRole('checkbox', {
      name: 'Undo Synthetic archive ritual for 18 Oct 2026',
      exact: true,
    }),
  ).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(
    page.getByLabel('Actions for Synthetic archive ritual', { exact: true }),
  ).toBeFocused();
  await openHabitAction(page, 'Synthetic archive ritual', 'Archive');
  await expect(page.locator('.habit-row')).toHaveCount(0);
  await page.goto('/#/today');
  await expandTodayContext(page);
  await expect(
    page
      .getByRole('region', { name: 'Daily Rituals' })
      .getByText('Synthetic archive ritual', { exact: true }),
  ).not.toBeVisible();
  await page.goto('/#/habits');
  await page.getByRole('button', { name: 'Archived', exact: true }).click();
  await openHabitAction(page, 'Synthetic archive ritual', 'History');
  await expect(
    history.getByRole('checkbox', {
      name: 'Undo Synthetic archive ritual for 18 Oct 2026',
      exact: true,
    }),
  ).toBeChecked();
  await expect(
    history.getByRole('checkbox', {
      name: 'Undo Synthetic archive ritual for 18 Oct 2026',
      exact: true,
    }),
  ).toBeDisabled();
  await page.keyboard.press('Escape');
  await openHabitAction(page, 'Synthetic archive ritual', 'Restore habit');
  await page.getByRole('button', { name: 'Active', exact: true }).click();
  await openHabitAction(page, 'Synthetic archive ritual', 'Edit');
  const editor = page.getByRole('dialog', { name: 'Edit habit', exact: true });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Edited synthetic ritual');
  await editor
    .getByLabel('Frequency', { exact: true })
    .selectOption('specific_weekdays');
  await editor.getByRole('checkbox', { name: 'Monday', exact: true }).check();
  await editor
    .getByRole('button', { name: 'Save changes', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await page.reload();
  if (page.url().endsWith('/today')) await expandTodayContext(page);
  await openHabitAction(page, 'Edited synthetic ritual', 'History');
  history = page.getByRole('dialog', {
    name: 'History: Edited synthetic ritual',
    exact: true,
  });
  await expect(
    history.getByRole('checkbox', {
      name: 'Undo Edited synthetic ritual for 18 Oct 2026',
      exact: true,
    }),
  ).toBeChecked();
  await expect(
    history.getByText('Completed · Not scheduled', { exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await openHabitAction(page, 'Edited synthetic ritual', 'Archive');
  await page.getByRole('button', { name: 'Archived', exact: true }).click();
  await openHabitAction(page, 'Edited synthetic ritual', 'Delete permanently');
  const confirmation = page.getByRole('dialog', {
    name: 'Delete habit permanently?',
    exact: true,
  });
  await expect(
    confirmation.getByRole('button', { name: 'Cancel', exact: true }),
  ).toBeFocused();
  await confirmation
    .getByRole('button', { name: 'Cancel', exact: true })
    .click();
  await expect(
    page.getByText('Edited synthetic ritual', { exact: true }),
  ).toBeVisible();
  await openHabitAction(page, 'Edited synthetic ritual', 'Delete permanently');
  await confirmation
    .getByRole('button', { name: 'Delete habit and history', exact: true })
    .click();
  await expect(page.locator('.habit-row')).toHaveCount(0);
  await page.reload();
  if (page.url().endsWith('/today')) await expandTodayContext(page);
  await expect(page.locator('.habit-row')).toHaveCount(0);
});

test('failed completion retains the unchecked state and failed creation retains the draft', async ({
  page,
}) => {
  await failStoreAdds(page, 'habitCompletions');
  await createHabitThroughUI(page, 'Synthetic failed completion');
  await page.goto('/#/today');
  await expandTodayContext(page);
  const checkbox = page.getByRole('checkbox', {
    name: 'Complete Synthetic failed completion for 19 Oct 2026',
    exact: true,
  });
  await checkbox.click();
  await expect(page.getByRole('alert')).toContainText(
    'previous state is unchanged',
  );
  await expect(checkbox).not.toBeChecked();
  await page.reload();
  if (page.url().endsWith('/today')) await expandTodayContext(page);
  await expect(checkbox).not.toBeChecked();
  await failStoreAdds(page, 'habits');
  await page.goto('/#/habits');
  await page.reload();
  if (page.url().endsWith('/today')) await expandTodayContext(page);
  await page.getByRole('button', { name: 'Create habit', exact: true }).click();
  const editor = page.getByRole('dialog', {
    name: 'Create habit',
    exact: true,
  });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Keep this synthetic habit draft');
  await editor
    .getByRole('button', { name: 'Create habit', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText('could not be saved');
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Keep this synthetic habit draft',
  );
});

test('daily habit creation, Today completion and undo persist across reloads', async ({
  page,
}) => {
  await createHabitThroughUI(page, 'Synthetic daily ritual');
  await page.reload();
  if (page.url().endsWith('/today')) await expandTodayContext(page);
  await expect(
    page.getByText('Synthetic daily ritual', { exact: true }),
  ).toBeVisible();
  await page.goto('/#/today');
  await expandTodayContext(page);
  const rituals = page.getByRole('region', { name: 'Daily Rituals' });
  await rituals
    .getByRole('checkbox', {
      name: 'Complete Synthetic daily ritual for 19 Oct 2026',
      exact: true,
    })
    .click();
  await expect(
    rituals.getByRole('checkbox', {
      name: 'Undo Synthetic daily ritual for 19 Oct 2026',
      exact: true,
    }),
  ).toBeChecked();
  await page.reload();
  if (page.url().endsWith('/today')) await expandTodayContext(page);
  await expect(
    rituals.getByRole('checkbox', {
      name: 'Undo Synthetic daily ritual for 19 Oct 2026',
      exact: true,
    }),
  ).toBeChecked();
  await rituals
    .getByRole('checkbox', {
      name: 'Undo Synthetic daily ritual for 19 Oct 2026',
      exact: true,
    })
    .click();
  await expect(
    rituals.getByRole('checkbox', {
      name: 'Complete Synthetic daily ritual for 19 Oct 2026',
      exact: true,
    }),
  ).not.toBeChecked();
  await page.reload();
  if (page.url().endsWith('/today')) await expandTodayContext(page);
  await expect(
    rituals.getByRole('checkbox', {
      name: 'Complete Synthetic daily ritual for 19 Oct 2026',
      exact: true,
    }),
  ).not.toBeChecked();
  await expect(page.locator('.task-row')).toHaveCount(0);
});
