import {
  test as base,
  expect,
  type Locator,
  type Page,
} from '@playwright/test';

export const test = base.extend<{ verifyConsole: void }>({
  verifyConsole: [
    async ({ context }, use) => {
      const errors: string[] = [];
      const externalRequests: string[] = [];
      context.on('request', (request) => {
        const url = new URL(request.url());
        if (
          (url.protocol === 'http:' || url.protocol === 'https:') &&
          url.origin !== 'http://127.0.0.1:4173'
        )
          externalRequests.push(url.origin);
      });
      const observe = (page: Page) => {
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => {
          if (message.type() === 'error') errors.push(message.text());
        });
      };
      context.on('page', observe);
      for (const page of context.pages()) observe(page);
      await use();
      expect(errors).toEqual([]);
      expect(externalRequests).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export async function expectDialogFocus(
  dialog: Locator,
  desktopTarget: Locator,
) {
  const touchLayout = await dialog.evaluate(
    () => matchMedia('(max-width: 767px), (pointer: coarse)').matches,
  );
  await expect(
    touchLayout ? dialog.getByRole('heading') : desktopTarget,
  ).toBeFocused();
}

export async function failTaskWrites(page: Page) {
  await failStoreAdds(page, 'tasks');
}

export async function failStoreAdds(page: Page, store: string) {
  await page.addInitScript((storeName) => {
    // Captured deliberately: the wrapper invokes the native method with the actual store as this.
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      if (this.name === storeName)
        throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
      return add.call(this, value, key);
    };
  }, store);
}
