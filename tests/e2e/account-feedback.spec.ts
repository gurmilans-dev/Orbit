import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const language of ['en', 'it'] as const) {
  test(`registration visibly waits, preserves failures and confirms the next step (${language})`, async ({
    page,
  }, info) => {
    const it = language === 'it';
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript((lang) => {
      localStorage.setItem('orbit.language', lang);
      localStorage.setItem('orbit.theme', 'dark');
    }, language);
    await page.route('**/api/v1/auth/session', (route) =>
      route.fulfill({ json: { account: null, csrf: 'a'.repeat(64) } }),
    );
    let finish!: () => void;
    const wait = new Promise<void>((resolve) => {
      finish = resolve;
    });
    let attempts = 0;
    await page.route('**/api/v1/auth/register', async (route) => {
      attempts++;
      if (attempts === 1) {
        await wait;
        await route.fulfill({
          status: 500,
          json: { code: 'server_unavailable' },
        });
      } else await route.fulfill({ status: 202, json: { ok: true } });
    });
    await page.goto('/#/settings');
    const create = it ? 'Crea account' : 'Create account';
    await page.getByRole('button', { name: create, exact: true }).click();
    const dialog = page.getByRole('dialog');
    const email = dialog.getByLabel(it ? 'Indirizzo email' : 'Email address');
    await email.fill('synthetic-feedback@example.test');
    await dialog
      .getByLabel('Password', { exact: true })
      .fill('Synthetic orbit passphrase!');
    await dialog.getByRole('button', { name: create, exact: true }).click();
    await expect(dialog.getByRole('status')).toContainText(
      it ? 'richiesta di registrazione' : 'Submitting registration',
    );
    await expect(dialog.locator('button[type=submit]')).toBeDisabled();
    await expect(email).toBeDisabled();
    expect(attempts).toBe(1);
    finish();
    await expect(dialog.getByRole('alert')).toContainText(
      it ? 'Il server non è disponibile' : 'The server is unavailable',
    );
    await expect(email).toHaveValue('synthetic-feedback@example.test');
    await expect(dialog.getByLabel('Password', { exact: true })).toHaveValue(
      'Synthetic orbit passphrase!',
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({ path: info.outputPath('email-error-phone.png') });
    await dialog.getByRole('button', { name: create, exact: true }).click();
    await expect(dialog).toHaveAccessibleName(
      it ? 'Controlla la tua email' : 'Check your email',
    );
    await expect(dialog.getByRole('heading')).toBeFocused();
    await expect(dialog).toContainText('synthetic-feedback@example.test');
    await expect(dialog).toContainText(it ? 'spam' : 'spam');
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.screenshot({ path: info.outputPath('email-success-phone.png') });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await dialog
      .getByRole('button', { name: it ? 'Accedi' : 'Sign in', exact: true })
      .click();
    await expect(dialog).toHaveAccessibleName(it ? 'Accedi' : 'Sign in');
    await expect(email).toHaveValue('synthetic-feedback@example.test');
    await expect(dialog.getByLabel('Password', { exact: true })).toBeEmpty();
  });
}

test('password recovery has progress and an explicit privacy-preserving completion', async ({
  page,
}) => {
  await page.route('**/api/v1/auth/session', (route) =>
    route.fulfill({ json: { account: null, csrf: 'a'.repeat(64) } }),
  );
  await page.route('**/api/v1/auth/forgot', (route) =>
    route.fulfill({ json: { ok: true } }),
  );
  await page.goto('/#/settings');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog
    .getByLabel('Email address')
    .fill('synthetic-recovery@example.test');
  await dialog.getByRole('button', { name: 'Forgot password?' }).click();
  await dialog.getByRole('button', { name: 'Send recovery email' }).click();
  await expect(dialog).toHaveAccessibleName('Check your email');
  await expect(dialog.getByRole('status')).toContainText(
    'If an account exists',
  );
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.locator('.account-section .form-feedback')).toContainText(
    'If an account exists',
  );
});

test('unverified accounts see resend progress, SMTP failure and successful retry', async ({
  page,
}) => {
  const account = {
    id: '77777777-7777-4777-8777-777777777777',
    email: 'synthetic-resend@example.test',
    verified: false,
  };
  await page.addInitScript(
    (value) =>
      localStorage.setItem('orbit.active-account', JSON.stringify(value)),
    account,
  );
  await page.route('**/api/v1/auth/session', (route) =>
    route.fulfill({ json: { account, csrf: 'b'.repeat(64) } }),
  );
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  let attempts = 0;
  await page.route('**/api/v1/auth/resend', async (route) => {
    attempts++;
    if (attempts === 1) {
      await wait;
      await route.fulfill({
        status: 503,
        json: { code: 'email_delivery_failed' },
      });
    } else await route.fulfill({ json: { ok: true } });
  });
  await page.goto('/#/settings');
  const section = page.locator('.account-section');
  await section
    .getByRole('button', { name: 'Resend verification email' })
    .click();
  await expect(
    section.getByRole('button', { name: 'Sending verification email…' }),
  ).toBeDisabled();
  release();
  await expect(section.getByRole('alert')).toContainText(
    'could not send the email',
  );
  await section
    .getByRole('button', { name: 'Resend verification email' })
    .click();
  await expect(section.locator('.form-feedback')).toContainText(
    'accepted for sending',
  );
  await expect(section.getByRole('alert')).toHaveCount(0);
});
