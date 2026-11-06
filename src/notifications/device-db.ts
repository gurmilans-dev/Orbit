import Dexie, { type Table } from 'dexie';
export interface DeviceBinding {
  key: 'binding';
  installationId: string;
  accountId: string | null;
  enabled: boolean;
  language: 'en' | 'it';
}
interface Receipt {
  key: string;
  expiresAt: number;
}
interface Revocation {
  key: string;
  accountId: string;
  installationId: string;
}
export class NotificationDatabase extends Dexie {
  declare meta: Table<DeviceBinding, string>;
  declare receipts: Table<Receipt, string>;
  declare revocations: Table<Revocation, string>;
  constructor(name = 'orbit-device-notifications') {
    super(name);
    this.version(1).stores({
      meta: 'key',
      receipts: 'key,expiresAt',
      revocations: 'key,accountId',
    });
  }
}
export const notificationDb = new NotificationDatabase();
export async function binding(
  database = notificationDb,
): Promise<DeviceBinding> {
  return database.transaction('rw', database.meta, async () => {
    const existing = await database.meta.get('binding');
    if (existing) return existing;
    const initial: DeviceBinding = {
      key: 'binding',
      installationId: crypto.randomUUID(),
      accountId: null,
      enabled: false,
      language: 'en',
    };
    await database.meta.add(initial);
    return initial;
  });
}
export async function bindAccount(
  accountId: string | null,
  database = notificationDb,
) {
  await binding(database);
  return database.transaction(
    'rw',
    database.meta,
    database.revocations,
    async () => {
      const current = (await database.meta.get('binding'))!;
      if (current.accountId === accountId) return;
      if (current.accountId)
        await database.revocations.put({
          key: `${current.accountId}/${current.installationId}`,
          accountId: current.accountId,
          installationId: current.installationId,
        });
      await database.meta.put({
        ...current,
        accountId,
        installationId: crypto.randomUUID(),
        enabled: false,
      });
    },
  );
}
export async function disableBinding(database = notificationDb) {
  await binding(database);
  return database.transaction(
    'rw',
    database.meta,
    database.revocations,
    async () => {
      const current = (await database.meta.get('binding'))!;
      if (current.accountId)
        await database.revocations.put({
          key: `${current.accountId}/${current.installationId}`,
          accountId: current.accountId,
          installationId: current.installationId,
        });
      await database.meta.put({ ...current, enabled: false });
    },
  );
}
export async function claimReceipt(
  key: string,
  expiresAt: number,
  database = notificationDb,
): Promise<boolean> {
  return database.transaction('rw', database.receipts, async () => {
    if (await database.receipts.get(key)) return false;
    await database.receipts.add({ key, expiresAt });
    return true;
  });
}
