import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { reviewBackup } from './event-helpers';

function sample() {
  const base = () => ({
    id: randomUUID(),
    createdAt: '2026-10-22T08:00:00.000Z',
    updatedAt: '2026-10-22T08:00:00.000Z',
  });
  return {
    app: 'orbit',
    formatVersion: 7,
    schemaVersion: 8,
    exportedAt: '2026-10-22T09:00:00.000Z',
    data: {
      tasks: [
        {
          ...base(),
          title: 'Synthetic urgent proposal',
          description: 'A meaningful deadline with a separate priority.',
          status: 'open',
          priority: 'high',
          scheduledDate: '2026-10-22',
          dueDate: '2026-10-21',
          favorite: true,
        },
        {
          ...base(),
          title: 'Synthetic due-today task',
          status: 'open',
          priority: 'medium',
          scheduledDate: '2026-10-22',
          dueDate: '2026-10-22',
        },
        {
          ...base(),
          title: 'Synthetic low-priority task',
          status: 'open',
          priority: 'low',
          scheduledDate: '2026-10-22',
          dueDate: '2026-10-26',
        },
      ],
      goals: [
        { ...base(), title: 'Synthetic active direction', status: 'active' },
        { ...base(), title: 'Synthetic paused direction', status: 'paused' },
      ],
      projects: [
        {
          ...base(),
          title: 'Synthetic completed project',
          status: 'completed',
        },
      ],
      inboxItems: [
        {
          ...base(),
          content: 'Synthetic thought for the Inbox',
          status: 'unprocessed',
        },
      ],
      habits: [
        {
          ...base(),
          title: 'Synthetic daily reading',
          status: 'active',
          schedule: { kind: 'daily' },
        },
      ],
      calendarEvents: [
        {
          ...base(),
          title: 'Synthetic planning meeting',
          startsAt: '2026-10-22T11:00:00.000Z',
          endsAt: '2026-10-22T12:00:00.000Z',
          timeZone: 'Europe/Rome',
          meetingUrl: 'https://example.test/meeting',
          contacts: [{ id: randomUUID(), email: 'synthetic@example.test' }],
          reminders: [{ id: randomUUID(), minutesBefore: 15 }],
        },
      ],
      dailyPlans: [],
      habitCompletions: [],
      rewards: [],
      rewardRedemptions: [],
      weeklyReviews: [],
    },
  };
}
async function load(page: Parameters<typeof reviewBackup>[0]) {
  await page.clock.install({ time: new Date('2026-10-22T09:00:00Z') });
  const review = await reviewBackup(page, sample());
  await review
    .getByRole('button', { name: 'Replace local data', exact: true })
    .click();
  await expect(review).not.toBeVisible();
}

test('priority and deadline signals stay distinct and completion removes urgency without changing saved priority', async ({
  page,
}) => {
  await load(page);
  await page.goto('/#/today');
  const urgent = page
    .locator('.task-row')
    .filter({ hasText: 'Synthetic urgent proposal' });
  await expect(urgent.locator('.priority-label')).toHaveText('High priority');
  await expect(urgent.locator('.deadline-missed')).toContainText(
    'deadline passed',
  );
  await expect(urgent.locator('.priority-label svg')).toHaveAttribute(
    'aria-hidden',
    'true',
  );
  expect(
    await urgent
      .locator('.priority-label')
      .evaluate((el) => getComputedStyle(el).color),
  ).not.toBe(
    await page
      .locator('.priority-medium')
      .evaluate((el) => getComputedStyle(el).color),
  );
  await urgent
    .getByRole('checkbox', {
      name: 'Complete Synthetic urgent proposal',
      exact: true,
    })
    .click();
  await expect(urgent).toHaveCount(0);
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await expect(urgent.locator('.priority-label')).toHaveText('High priority');
  await expect(urgent.locator('.status-danger, .status-warning')).toHaveCount(
    0,
  );
  await urgent.locator('summary').press('Enter');
  const edit = urgent.getByRole('button', { name: 'Edit', exact: true });
  await expect(edit.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  await edit.press('Enter');
  const editor = page.getByRole('dialog', { name: 'Edit task', exact: true });
  await expect(editor.getByLabel('Priority', { exact: true })).toHaveValue(
    'high',
  );
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.goto('/#/settings');
  const sync = page.locator('.content-footer .sync-status');
  await expect(sync).toContainText('Saved locally');
  await expect(sync.locator('.status-success')).toHaveCount(0);
  await expect(sync.locator('svg')).toHaveAttribute('aria-hidden', 'true');
});

test('semantic colors, icons and validation reflow in both themes with Italian mobile labels', async ({
  page,
}) => {
  test.setTimeout(180000);
  await load(page);
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const theme of ['light', 'dark']) {
      await page.evaluate((theme) => {
        localStorage.setItem('orbit.theme', theme);
        document.documentElement.dataset.theme = theme;
      }, theme);
      for (const route of [
        'today',
        'planner',
        'goals',
        'projects',
        'inbox',
        'habits',
        'settings',
      ]) {
        await page.goto(`/#/${route}`);
        await expect(page.locator('main h1')).toBeVisible();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        if (route === 'today' || route === 'settings') {
          expect(
            (
              await new AxeBuilder({ page })
                .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
                .analyze()
            ).violations,
          ).toEqual([]);
        }
      }
      await page.goto('/#/today');
      await expect(page.locator('.priority-high')).toBeVisible();
      await page.screenshot({
        path: `test-results/professional-${test.info().project.name}-${width}-${theme}.png`,
        fullPage: true,
      });
    }
  }
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/#/settings');
  await page
    .locator('label')
    .filter({ has: page.locator('input[value="it"]') })
    .click();
  await page.goto('/#/today');
  await expect(page.locator('.priority-high')).toHaveText('Priorità alta');
  await page
    .getByRole('button', { name: 'Aggiungi attività', exact: true })
    .click();
  const editor = page.getByRole('dialog', {
    name: 'Aggiungi attività',
    exact: true,
  });
  await editor
    .getByRole('button', { name: 'Aggiungi attività', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText('Inserisci un titolo');
  await expect(editor.getByRole('alert')).toBeFocused();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await editor.getByRole('button', { name: 'Annulla', exact: true }).click();
  await page.setViewportSize({ width: 812, height: 375 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
