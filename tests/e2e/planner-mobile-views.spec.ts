import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

for (const variant of [
  { width: 320, language: 'en', theme: 'dark', enlarged: true },
  { width: 375, language: 'it', theme: 'light', enlarged: false },
  { width: 768, language: 'en', theme: 'light', enlarged: false },
  { width: 1023, language: 'it', theme: 'dark', enlarged: false },
]) {
  test(`mobile Planner views differ at ${variant.width}px in ${variant.language}`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({
      width: variant.width,
      height: variant.width === 768 ? 375 : 900,
    });
    await page.clock.install({ time: new Date('2026-10-19T10:00:00Z') });
    await page.addInitScript(({ language, theme }) => {
      localStorage.setItem('orbit.language', language);
      localStorage.setItem('orbit.theme', theme);
    }, variant);
    await page.goto('/#/planner');
    if (variant.enlarged)
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
      });
    const italian = variant.language === 'it';
    const calendar = page.getByRole('button', {
      name: italian ? 'Calendario' : 'Calendar',
      exact: true,
    });
    const agenda = page.getByRole('button', {
      name: italian ? 'Elenco' : 'Agenda',
      exact: true,
    });
    const month = page.getByRole('button', {
      name: italian ? 'Mese' : 'Month',
      exact: true,
    });
    const visibleDays = page.locator('.week-agenda .planner-day:visible');
    await expect(visibleDays).toHaveCount(1);
    await expect(visibleDays).toHaveAttribute('id', 'planner-day-2026-10-19');
    await expect(page.locator('.week-canvas')).not.toBeVisible();
    await agenda.click();
    await expect(agenda).toBeFocused();
    await expect(visibleDays).toHaveCount(7);
    await expect(
      page.locator('#planner-day-2026-10-19 .planner-day-counts'),
    ).toBeVisible();
    await expect(
      page.locator('#planner-day-2026-10-25 .planner-day-counts'),
    ).toBeVisible();
    await expect(page.locator('.planner-day-add:visible')).toHaveCount(0);
    await page.locator('.week-days button').nth(3).click();
    const thursday = page.locator('#planner-day-2026-10-22');
    await expect(thursday).toBeFocused();
    await expect(thursday).toHaveAttribute('data-selected', 'true');
    const addTask = italian ? 'Aggiungi attività' : 'Add task';
    await page.getByRole('button', { name: addTask, exact: true }).click();
    const editor = page.getByRole('dialog', { name: addTask, exact: true });
    await expect(
      editor.getByLabel(italian ? 'Data pianificata' : 'Scheduled date', {
        exact: true,
      }),
    ).toHaveValue('2026-10-22');
    await editor
      .getByLabel(italian ? 'Titolo' : 'Title', { exact: true })
      .fill('Synthetic mobile weekly task');
    await editor.getByRole('button', { name: addTask, exact: true }).click();
    await expect(editor).not.toBeVisible();
    await expect(
      thursday.getByText('Synthetic mobile weekly task', { exact: true }),
    ).toBeVisible();
    await calendar.click();
    await expect(visibleDays).toHaveCount(1);
    await expect(thursday).toBeVisible();
    await page.locator('.week-days button').first().click();
    await expect(thursday).not.toBeVisible();
    await agenda.click();
    await expect(
      thursday.getByText('Synthetic mobile weekly task', { exact: true }),
    ).toBeVisible();
    await page.reload();
    if (variant.enlarged)
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
      });
    await expect(agenda).toHaveAttribute('aria-pressed', 'true');
    await expect(visibleDays).toHaveCount(7);
    await expect(page.locator('#planner-day-2026-10-19')).toHaveAttribute(
      'data-selected',
      'true',
    );
    await expect(
      thursday.getByText('Synthetic mobile weekly task', { exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
    await page.screenshot({
      path: testInfo.outputPath('mobile-weekly-agenda.png'),
      fullPage: true,
    });
    await month.click();
    await expect(page.locator('.month-calendar')).toBeVisible();
    await expect(visibleDays).toHaveCount(1);
  });
}
