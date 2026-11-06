import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { OrbitDatabase } from '../db';
import {
  captureInboxItem,
  convertInboxItem,
  deleteInboxItem,
  listInboxItems,
  readInboxSummary,
  setInboxArchived,
} from './inbox';
import { inboxTaskDraft } from '../../features/inbox/inbox-rules';

let database: OrbitDatabase;
beforeEach(() => {
  database = new OrbitDatabase(`orbit-inbox-test-${crypto.randomUUID()}`);
});
afterEach(async () => {
  await database.delete();
});

async function capture() {
  await captureInboxItem(database, '  Synthetic thought\nMore context  ');
  const item = (await listInboxItems(database))[0];
  if (!item) throw new Error('Missing capture fixture');
  return item;
}
describe('Inbox reliability', () => {
  it('validates capture, persists archive/restore and deletes independently', async () => {
    await expect(captureInboxItem(database, '  ')).rejects.toThrow();
    const item = await capture();
    expect(item.content).toBe('Synthetic thought\nMore context');
    await setInboxArchived(database, item.id, true);
    database.close();
    await database.open();
    expect((await listInboxItems(database))[0]?.status).toBe('archived');
    await setInboxArchived(database, item.id, false);
    expect((await listInboxItems(database))[0]?.status).toBe('unprocessed');
    await deleteInboxItem(database, item.id);
    expect(await listInboxItems(database)).toHaveLength(0);
  });
  it('converts exactly once under concurrent requests and retains original text', async () => {
    const item = await capture();
    const draft = inboxTaskDraft(item, '2026-10-19');
    const results = await Promise.allSettled([
      convertInboxItem(database, item.id, draft),
      convertInboxItem(database, item.id, draft),
    ]);
    expect(
      results.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    expect(await database.tasks.count()).toBe(1);
    expect((await database.tasks.toArray())[0]).toMatchObject({
      title: 'Synthetic thought',
      description: item.content,
      scheduledDate: '2026-10-19',
    });
    expect((await listInboxItems(database))[0]).toMatchObject({
      content: item.content,
      status: 'processed',
    });
    await expect(setInboxArchived(database, item.id, true)).rejects.toThrow(
      'cannot be returned',
    );
    await deleteInboxItem(database, item.id);
    expect(await database.tasks.count()).toBe(1);
  });
  it('rolls back the task if updating the original item fails', async () => {
    const item = await capture();
    const fail = () => {
      throw new Error('Synthetic final-write failure');
    };
    database.inboxItems.hook('updating', fail);
    await expect(
      convertInboxItem(database, item.id, inboxTaskDraft(item, '2026-10-19')),
    ).rejects.toThrow('could not be converted');
    database.inboxItems.hook('updating').unsubscribe(fail);
    expect(await database.tasks.count()).toBe(0);
    expect(await database.inboxItems.get(item.id)).toEqual(item);
  });
  it('preserves long captures in the description when pre-filling a bounded title', async () => {
    const item = await capture();
    const content = 'Synthetic long text '.repeat(30);
    const draft = inboxTaskDraft({ ...item, content }, '2026-10-19');
    expect(draft.title).toHaveLength(200);
    expect(draft.description).toBe(content);
  });
  it('summarises only unprocessed items, newest first, without changing them', async () => {
    await captureInboxItem(database, 'Synthetic older thought');
    await captureInboxItem(database, 'Synthetic archived thought');
    const archived = (await listInboxItems(database)).find(
      (item) => item.content === 'Synthetic archived thought',
    );
    if (!archived) throw new Error('Missing archive fixture');
    await setInboxArchived(database, archived.id, true);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await captureInboxItem(database, 'Synthetic newest thought');
    const summary = await readInboxSummary(database, 1);
    expect(summary.count).toBe(2);
    expect(summary.latest.map((item) => item.content)).toEqual([
      'Synthetic newest thought',
    ]);
    expect(await database.inboxItems.count()).toBe(3);
  });
});
