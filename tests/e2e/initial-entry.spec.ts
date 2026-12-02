import { expect, test } from './fixtures';
test('standalone display mode honors a legacy launch without an iOS navigator property', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('orbit.start-page', 'planner');
    const original = window.matchMedia.bind(window);
    window.matchMedia = (query) => {
      const media = original(query);
      if (query === '(display-mode: standalone)')
        Object.defineProperty(media, 'matches', { value: true });
      return media;
    };
  });
  await page.goto('/#/today');
  await expect(page).toHaveURL(/#\/planner$/);
});
test('PWA launch and legacy standalone entry honor the saved start without redirecting manual navigation or deep links', async ({
  page,
  context,
}) => {
  await context.addInitScript(() => {
    if (location.protocol === 'http:' || location.protocol === 'https:')
      localStorage.setItem('orbit.start-page', 'planner');
  });
  await page.goto('/#/today');
  await expect(page).toHaveURL(/#\/today$/);
  await context.addInitScript(() =>
    Object.defineProperty(navigator, 'standalone', {
      configurable: true,
      value: true,
    }),
  );
  await page.goto('about:blank');
  await page.goto('/#/today');
  await expect(page).toHaveURL(/#\/planner$/);
  await page.getByRole('link', { name: 'Today', exact: true }).click();
  await expect(page).toHaveURL(/#\/today$/);
  await page.getByRole('button', { name: 'Add task', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Add task', exact: true });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Synthetic resume draft');
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange')),
  );
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic resume draft',
  );
  await expect(page).toHaveURL(/#\/today$/);
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
  await editor
    .getByRole('button', { name: 'Discard changes', exact: true })
    .click();
  await page.goto('/?launch=pwa');
  await expect(page).toHaveURL(/\/#\/planner$/);
  const id = '00000000-0000-4000-8000-000000000001';
  await page.goto(`/?launch=pwa#/planner?event=${id}&account=${id}`);
  await expect(page).toHaveURL(
    `http://127.0.0.1:4173/#/planner?event=${id}&account=${id}`,
  );
  await expect(
    page.getByRole('dialog', { name: 'Appointment details' }),
  ).toContainText('no longer available');
  await page.goto('/?launch=pwa&other=keep#/today');
  await expect(page).toHaveURL('http://127.0.0.1:4173/?other=keep#/today');
});
test('a marked start supports Today and blocked preferences retain a session choice with explicit feedback', async ({
  page,
}) => {
  await page.goto('/?launch=pwa');
  await expect(page).toHaveURL(/#\/today$/);
  await page.goto('/#/settings');
  await page.evaluate(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'orbit.start-page')
        throw new DOMException(
          'Synthetic blocked preference',
          'QuotaExceededError',
        );
      original.call(this, key, value);
    };
  });
  const preference = page.getByRole('region', {
    name: 'Start page on this device',
  });
  await preference.getByRole('radio', { name: 'Planner', exact: true }).check();
  await expect(preference.getByRole('alert')).toContainText('for this visit');
  await page.goto('/#/');
  await expect(page).toHaveURL(/#\/planner$/);
});
