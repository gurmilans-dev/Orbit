import { expect, test } from '@playwright/test';

for (const width of [375, 1440]) {
  test(`production CSP preserves routes, theme and validated task persistence at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const violations: string[] = [];
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.name));
    page.on('console', (message) => {
      if (message.type() === 'error' && message.text().startsWith('CSP:'))
        violations.push(message.text());
    });
    await page.addInitScript(() => {
      localStorage.setItem('orbit.language', 'en');
      localStorage.setItem('orbit.theme', 'dark');
      document.addEventListener('securitypolicyviolation', (event) => {
        console.error(`CSP:${event.violatedDirective}:${event.blockedURI}`);
      });
    });
    const initial = await page.goto('/#/today');
    expect(initial?.headers()['content-security-policy']).toContain(
      "script-src 'self'",
    );
    for (const path of [
      'today',
      'inbox',
      'planner',
      'habits',
      'goals',
      'projects',
      'rewards',
      'review',
      'settings',
    ]) {
      await page.goto(`/#/${path}`);
      await expect(
        page.getByRole('main').getByRole('heading', { level: 1 }),
      ).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    }
    await page.goto('/#/today');
    await page
      .getByRole('main')
      .getByRole('button', { name: 'Add task', exact: true })
      .click();
    const dialog = page.getByRole('dialog', { name: 'Add task', exact: true });
    await dialog.getByLabel('Title', { exact: true }).fill('   ');
    await dialog.getByRole('button', { name: 'Add task', exact: true }).click();
    await expect(dialog.getByRole('alert')).toBeVisible();
    await dialog
      .getByLabel('Title', { exact: true })
      .fill('Synthetic CSP task');
    await dialog.getByRole('button', { name: 'Add task', exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await page.reload();
    await expect(
      page.getByText('Synthetic CSP task', { exact: true }),
    ).toBeVisible();
    expect(violations).toEqual([]);
    expect(errors).toEqual([]);
  });
}
