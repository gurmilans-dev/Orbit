import { expect, test, failTaskWrites } from './fixtures';

test('capture, archive/restore, conversion and deletion persist coherently', async ({
  page,
}) => {
  await page.goto('/#/inbox');
  await page
    .getByRole('textbox', { name: 'Capture a thought' })
    .fill('Synthetic Inbox thought');
  await page
    .getByRole('textbox', { name: 'Capture a thought' })
    .press('Control+Enter');
  await expect(page.locator('.inbox-item')).toContainText(
    'Synthetic Inbox thought',
  );
  await page.reload();
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(page.locator('.inbox-item')).toHaveCount(0);
  await page.getByRole('button', { name: 'Archived', exact: true }).click();
  await page
    .getByRole('button', { name: 'Restore to Inbox', exact: true })
    .click();
  await page.getByRole('button', { name: 'Active', exact: true }).click();
  await page
    .getByRole('button', { name: 'Convert to task', exact: true })
    .click();
  const editor = page.getByRole('dialog', { name: 'Convert to task' });
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Synthetic Inbox thought',
  );
  await editor
    .getByRole('button', { name: 'Create task', exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await expect(page.locator('.inbox-item')).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: 'Processed', exact: true }).click();
  await expect(page.locator('.inbox-item')).toContainText(
    'Synthetic Inbox thought',
  );
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Delete Inbox item?' })
    .getByRole('button', { name: 'Delete item', exact: true })
    .click();
  await expect(page.locator('.inbox-item')).toHaveCount(0);
  await page.goto('/#/today');
  await expect(
    page.getByText('Synthetic Inbox thought', { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText('Synthetic Inbox thought', { exact: true }),
  ).toBeVisible();
});

test('failed conversion keeps the original capture and the edited draft', async ({
  page,
}) => {
  await failTaskWrites(page);
  await page.goto('/#/inbox');
  await page
    .getByRole('textbox', { name: 'Capture a thought' })
    .fill('Synthetic retained thought');
  await page.getByRole('button', { name: 'Add to Inbox', exact: true }).click();
  await page
    .getByRole('button', { name: 'Convert to task', exact: true })
    .click();
  const editor = page.getByRole('dialog', { name: 'Convert to task' });
  await editor
    .getByLabel('Title', { exact: true })
    .fill('Edited unsaved thought');
  await editor
    .getByRole('button', { name: 'Create task', exact: true })
    .click();
  await expect(editor.getByRole('alert')).toContainText(
    'could not be converted',
  );
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(
    'Edited unsaved thought',
  );
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
  await editor
    .getByRole('button', { name: 'Discard changes', exact: true })
    .click();
  await expect(page.locator('.inbox-item')).toContainText(
    'Synthetic retained thought',
  );
  await page.reload();
  await expect(page.locator('.inbox-item')).toContainText(
    'Synthetic retained thought',
  );
});
