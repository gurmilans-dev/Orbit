import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomUUID } from 'node:crypto';
import { emailToken } from '../../server/tests/helpers';
import { addTodayTask } from '../e2e/task-helpers';
import { emptySnapshot } from '../../shared/contracts';
import { createEventThroughUI } from '../e2e/event-helpers';
import { openAppointmentSearch } from '../e2e/appointment-search-helpers';
const password = 'Synthetic orbit passphrase!';
let address = 10;
test.beforeEach(async ({ request, context }) => {
  await request.post('/__test/build', { data: 'a' });
  await context.setExtraHTTPHeaders({
    'x-orbit-test-device': String(address++),
  });
});
async function signIn(page: Page, email: string) {
  await page.bringToFront();
  await page.goto('/#/settings');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Sign in', exact: true });
  await dialog.getByLabel('Email address').fill(email);
  await dialog.getByLabel('Password', { exact: true }).fill(password);
  await dialog.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.account-identity')).toContainText(email);
  await expect(page.locator('.account-identity')).toContainText('Synced');
}

test('cloud changes after a restore confirmation opens are preserved and require a new review', async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const email = await register(page);
  await signIn(page, email);
  await page.goto('/#/today');
  await addTodayTask(page, 'Synthetic work before restore review');
  await page.goto('/#/settings');
  await page.getByRole('button', { name: 'Sync now' }).click();
  await expect(page.locator('.account-identity')).toContainText('Synced');
  const secondContext = await browser.newContext({
    baseURL: baseURL!,
    extraHTTPHeaders: { 'x-orbit-test-device': String(address++) },
  });
  try {
    const second = await secondContext.newPage();
    await signIn(second, email);
    await page.bringToFront();
    await page.getByLabel('Restore from a backup').setInputFiles({
      name: 'synthetic-reviewed-empty.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          app: 'orbit',
          formatVersion: 7,
          schemaVersion: 8,
          exportedAt: new Date().toISOString(),
          data: emptySnapshot(),
        }),
      ),
    });
    const confirm = page.getByRole('dialog', {
      name: 'Replace account data on all devices?',
    });
    await expect(confirm).toBeVisible();
    await second.bringToFront();
    await second.goto('/#/today');
    await addTodayTask(second, 'Synthetic new work after restore review');
    await second.goto('/#/settings');
    await second.getByRole('button', { name: 'Sync now' }).click();
    await expect(second.locator('.account-identity')).toContainText('Synced');
    await page.bringToFront();
    await confirm
      .getByRole('button', { name: 'Replace account data', exact: true })
      .click();
    await expect(confirm.getByRole('alert')).toContainText(
      'Another device changed',
    );
    await confirm.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.goto('/#/today');
    await expect(
      page.getByText('Synthetic work before restore review', { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText('Synthetic new work after restore review', {
        exact: true,
      }),
    ).toBeVisible();
  } finally {
    await secondContext.close();
  }
});
test('account switching requires connectivity and never exposes the previous workspace to a different account', async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  const emailA = await register(page);
  await signIn(page, emailA);
  await capture(page, 'Only belongs to account A');
  const isolated = await browser.newContext({
    baseURL: baseURL!,
    extraHTTPHeaders: { 'x-orbit-test-device': String(address++) },
  });
  const other = await isolated.newPage();
  try {
    const emailB = await register(other);
    await page.bringToFront();
    await page.goto('/#/planner');
    await page.getByRole('button', { name: 'Month', exact: true }).click();
    const today = await page
      .locator('.month-day[aria-pressed="true"]')
      .getAttribute('data-date');
    await page.getByRole('button', { name: 'Next month', exact: true }).click();
    await expect(
      page.locator('.month-day[aria-pressed="true"]'),
    ).not.toHaveAttribute('data-date', today!);
    await page.goto('/#/settings');
    const sibling = await context.newPage();
    await sibling.goto('/#/settings');
    await page.bringToFront();
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Sign in', exact: true });
    await dialog.getByLabel('Email address').fill(emailB);
    await dialog.getByLabel('Password', { exact: true }).fill(password);
    await dialog.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(dialog).toContainText('Connect to the internet');
    await expect(page.locator('.account-identity')).toContainText(emailA);
    await context.setOffline(false);
    await dialog.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await sibling.bringToFront();
    await expect(sibling.locator('.account-identity')).toContainText(emailB);
    await page.bringToFront();
    await page.goto('/#/planner');
    await expect(
      page.locator('.month-day[aria-pressed="true"]'),
    ).toHaveAttribute('data-date', today!);
    await page.goto('/#/inbox');
    await expect(
      page.getByText('Only belongs to account A', { exact: true }),
    ).not.toBeVisible();
    await signIn(other, emailB);
    await other.goto('/#/inbox');
    await expect(
      other.getByText('Only belongs to account A', { exact: true }),
    ).not.toBeVisible();
  } finally {
    await isolated.close();
    await context.setOffline(false);
  }
});

test('switching back to an account preserves its work after another account was active', async ({
  page,
  browser,
  baseURL,
}) => {
  const emailA = await register(page);
  await signIn(page, emailA);
  await capture(page, 'Only belongs to account A');
  const isolated = await browser.newContext({
    baseURL: baseURL!,
    extraHTTPHeaders: { 'x-orbit-test-device': String(address++) },
  });
  const other = await isolated.newPage();
  try {
    const emailB = await register(other);
    await signIn(page, emailB);
    await page.goto('/#/inbox');
    await expect(
      page.getByText('Only belongs to account A', { exact: true }),
    ).not.toBeVisible();
    await signIn(page, emailA);
    await page.goto('/#/inbox');
    await expect(
      page.getByText('Only belongs to account A', { exact: true }),
    ).toBeVisible();
  } finally {
    await isolated.close();
  }
});
test('appointment search follows cloud changes and clears the active query when another tab switches accounts', async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const emailA = await register(page);
  await signIn(page, emailA);
  const phone = await browser.newContext({
    baseURL: baseURL!,
    extraHTTPHeaders: { 'x-orbit-test-device': String(address++) },
    viewport: { width: 375, height: 812 },
  });
  const mobile = await phone.newPage();
  try {
    const emailB = await register(mobile);
    await page.goto('/#/planner');
    await createEventThroughUI(
      page,
      'Synthetic cloud searchable appointment',
      '2028-02-29',
    );
    await page.goto('/#/settings');
    await page.getByRole('button', { name: 'Sync now', exact: true }).click();
    await expect(page.locator('.account-identity')).toContainText('Synced');
    await signIn(mobile, emailA);
    await mobile.goto('/#/planner');
    await openAppointmentSearch(mobile, 'cloud searchable');
    await page.goto('/#/planner');
    await openAppointmentSearch(page, 'cloud searchable');
    const mobileRow = mobile.locator('.appointment-search .event-row');
    await mobileRow.locator('summary').click();
    await mobileRow.getByRole('button', { name: 'Edit', exact: true }).click();
    const editor = mobile.getByRole('dialog', {
      name: 'Edit appointment',
      exact: true,
    });
    await editor
      .getByLabel('Title', { exact: true })
      .fill('Synthetic cloud searchable updated');
    await editor.getByRole('button', { name: 'Save changes' }).click();
    await expect(editor).not.toBeVisible();
    await mobile.goto('/#/settings');
    await mobile.getByRole('button', { name: 'Sync now', exact: true }).click();
    await expect(mobile.locator('.account-identity')).toContainText('Synced');
    await page.bringToFront();
    await expect(page.locator('.appointment-search .event-row')).toContainText(
      'Synthetic cloud searchable updated',
      { timeout: 20_000 },
    );
    await expect(page.getByRole('searchbox')).toHaveValue('cloud searchable');
    const switcher = await context.newPage();
    await signIn(switcher, emailB);
    await expect(page.locator('.appointment-search')).toHaveCount(0);
    await page.bringToFront();
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.getByRole('searchbox').fill('cloud searchable');
    await expect(page.locator('.appointment-search .event-row')).toHaveCount(0);
    await expect(
      page.getByText(
        'No matching appointments. Try different words or another period.',
        { exact: true },
      ),
    ).toBeVisible();
    await switcher.close();
  } finally {
    await phone.close();
  }
});

async function register(page: Page) {
  await page.bringToFront();
  const email = `orbit-pwa-${randomUUID()}@example.test`;
  await page.goto('/#/settings');
  await page
    .getByRole('button', { name: 'Create account', exact: true })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Create account' });
  await dialog.getByLabel('Email address').fill(email);
  await dialog.getByLabel('Password', { exact: true }).fill(password);
  await dialog
    .getByRole('button', { name: 'Create account', exact: true })
    .click();
  await expect(
    page.getByRole('dialog', { name: 'Check your email' }),
  ).toBeVisible();
  await page
    .getByRole('dialog', { name: 'Check your email' })
    .getByRole('button', { name: 'Close', exact: true })
    .click();
  await page.goto(`/#/settings?verify=${await emailToken(email, 'verify')}`);
  await page
    .getByRole('dialog', { name: 'Verify email' })
    .getByRole('button', { name: 'Verify email', exact: true })
    .click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  return email;
}
async function capture(page: Page, text: string) {
  await page.bringToFront();
  await page.goto('/#/inbox');
  await page.getByRole('textbox', { name: 'Capture a thought' }).fill(text);
  await page.getByRole('button', { name: 'Add to Inbox', exact: true }).click();
  await expect(
    page.getByRole('textbox', { name: 'Capture a thought' }),
  ).toBeEmpty();
}
test('registration, verified login, reviewed guest copying, cached offline access and cross-tab sign-out preserve data', async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  await capture(page, 'Synthetic guest original');
  const email = await register(page);
  await signIn(page, email);
  await page.getByRole('button', { name: 'Review guest data' }).click();
  const copy = page.getByRole('dialog', {
    name: 'Copy guest data into this account?',
  });
  await expect(copy).toContainText('Guest records: 1');
  await copy.getByRole('button', { name: 'Copy reviewed data' }).click();
  await expect(copy).not.toBeVisible();
  const phone = await browser.newContext({
    baseURL: baseURL!,
    extraHTTPHeaders: { 'x-orbit-test-device': String(address++) },
    viewport: { width: 375, height: 812 },
  });
  const mobile = await phone.newPage();
  try {
    await signIn(mobile, email);
    await mobile.goto('/#/inbox');
    await expect(
      mobile.getByText('Synthetic guest original', { exact: true }),
    ).toBeVisible();
    await page.goto('/#/settings');
    await expect(
      page.getByText('App ready for offline reopening', { exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
      .toBe(true);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('.account-identity')).toContainText(email);
    await capture(page, 'Synthetic offline unsent account capture');
    const sibling = await context.newPage();
    await sibling.goto('/#/settings');
    await expect(sibling.locator('.account-identity')).toContainText(email);
    await page.goto('/#/settings');
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Sign out', exact: true })
      .click();
    await expect(
      sibling.getByText('Using this device without an account', {
        exact: true,
      }),
    ).toBeVisible();
    await page.goto('/#/inbox');
    await expect(
      page.getByText('Synthetic guest original', { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText('Synthetic offline unsent account capture', {
        exact: true,
      }),
    ).not.toBeVisible();
    await context.setOffline(false);
    await signIn(page, email);
    await mobile.goto('/#/settings');
    await mobile.getByRole('button', { name: 'Sync now' }).click();
    await mobile.goto('/#/inbox');
    await expect(
      mobile.getByText('Synthetic offline unsent account capture', {
        exact: true,
      }),
    ).toBeVisible();
  } finally {
    await phone.close();
  }
});
test('offline conflict comparison preserves changed fields, supports keyboard use and guards cross-device replacement', async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  const email = await register(page);
  await signIn(page, email);
  await page.goto('/#/today');
  await addTodayTask(page, 'Synthetic shared task');
  await page.goto('/#/settings');
  await page.getByRole('button', { name: 'Sync now' }).click();
  await expect(page.locator('.account-identity')).toContainText('Synced');
  const phone = await browser.newContext({
    baseURL: baseURL!,
    extraHTTPHeaders: { 'x-orbit-test-device': String(address++) },
    viewport: { width: 375, height: 812 },
  });
  const mobile = await phone.newPage();
  const edit = async (
    target: Page,
    field: 'Title' | 'Description',
    value: string,
  ) => {
    await target.goto('/#/today');
    const row = target
      .locator('.task-row')
      .filter({ hasText: 'Synthetic shared task' });
    await row.locator('summary').click();
    await row.getByRole('button', { name: 'Edit', exact: true }).click();
    const dialog = target.getByRole('dialog', { name: 'Edit task' });
    await dialog.getByLabel(field, { exact: true }).fill(value);
    await dialog.getByRole('button', { name: 'Save changes' }).click();
  };
  try {
    await signIn(mobile, email);
    await phone.setOffline(true);
    await edit(mobile, 'Description', 'Notes from offline phone');
    await edit(page, 'Title', 'PC renamed this task');
    await page.goto('/#/settings');
    await page.getByRole('button', { name: 'Sync now' }).click();
    await expect(page.locator('.account-identity')).toContainText('Synced');
    await phone.setOffline(false);
    await mobile.goto('/#/settings');
    await mobile.getByRole('button', { name: 'Sync now' }).click();
    await expect(
      mobile.getByRole('heading', { name: 'Changes to review' }),
    ).toBeVisible();
    await mobile.getByRole('button', { name: 'Compare', exact: true }).click();
    const comparison = mobile.getByRole('dialog', { name: 'Compare changes' });
    await expect(comparison).toContainText('Notes from offline phone');
    await expect(comparison).toContainText('PC renamed this task');
    expect(
      (await new AxeBuilder({ page: mobile }).analyze()).violations,
    ).toEqual([]);
    await comparison
      .getByRole('button', { name: 'Keep this device’s changes' })
      .focus();
    await mobile.keyboard.press('Enter');
    await expect(comparison).not.toBeVisible();
    await mobile.goto('/#/today');
    await expect(
      mobile.getByText('PC renamed this task', { exact: true }),
    ).toBeVisible();
    await expect(
      mobile.getByText('Notes from offline phone', { exact: true }),
    ).toBeVisible();
    await page.bringToFront();
    await page.goto('/#/settings');
    const replacement = {
      app: 'orbit',
      formatVersion: 5,
      schemaVersion: 6,
      exportedAt: new Date().toISOString(),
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
    };
    await page.getByLabel('Restore from a backup').setInputFiles({
      name: 'synthetic-empty.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(replacement)),
    });
    const confirm = page.getByRole('dialog', {
      name: 'Replace account data on all devices?',
    });
    await expect(confirm).toContainText('across your devices');
    await confirm
      .getByRole('button', { name: 'Replace account data', exact: true })
      .click();
    await expect(confirm).not.toBeVisible();
    await mobile.goto('/#/settings');
    await mobile.getByRole('button', { name: 'Sync now' }).click();
    await mobile.goto('/#/today');
    await expect(
      mobile.getByText('PC renamed this task', { exact: true }),
    ).not.toBeVisible();
  } finally {
    await phone.close();
    await context.setOffline(false);
  }
});
