import type { OrbitDatabase } from '../db';
import { PersistenceError } from '../storage-errors';
import {
  inboxItemSchema,
  type InboxItem,
  type TaskDraft,
} from '../../types/domain';
import { ActionError } from '../../lib/action-errors';
import { createTask } from './tasks';

export async function captureInboxItem(
  database: OrbitDatabase,
  content: string,
): Promise<void> {
  const now = new Date().toISOString();
  const item = inboxItemSchema.parse({
    id: crypto.randomUUID(),
    content,
    status: 'unprocessed',
    createdAt: now,
    updatedAt: now,
  });
  try {
    await database.inboxItems.add(item);
  } catch (cause) {
    throw new PersistenceError(
      'The capture could not be saved. Keep your text and try again.',
      cause,
    );
  }
}

export async function listInboxItems(
  database: OrbitDatabase,
): Promise<InboxItem[]> {
  try {
    return (await database.inboxItems.toArray())
      .map((item) => inboxItemSchema.parse(item))
      .sort(
        (a, b) =>
          b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
      );
  } catch (cause) {
    throw new PersistenceError(
      'Your Inbox could not be loaded. Stored records have not been changed.',
      cause,
    );
  }
}

/** Unprocessed count and newest excerpts, read through the status index. */
export async function readInboxSummary(
  database: OrbitDatabase,
  previewLimit = 2,
): Promise<{ count: number; latest: InboxItem[] }> {
  try {
    const items = (
      await database.inboxItems.where('status').equals('unprocessed').toArray()
    )
      .map((item) => inboxItemSchema.parse(item))
      .sort(
        (a, b) =>
          b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
      );
    return { count: items.length, latest: items.slice(0, previewLimit) };
  } catch (cause) {
    throw new PersistenceError(
      'Your Inbox could not be loaded. Stored records have not been changed.',
      cause,
    );
  }
}

async function requireInboxItem(
  database: OrbitDatabase,
  id: string,
): Promise<InboxItem> {
  const stored = await database.inboxItems.get(id);
  if (!stored)
    throw new ActionError(
      'This Inbox item no longer exists. Reload the list to continue.',
    );
  return inboxItemSchema.parse(stored);
}

export async function setInboxArchived(
  database: OrbitDatabase,
  id: string,
  archived: boolean,
): Promise<void> {
  try {
    await database.transaction('rw', database.inboxItems, async () => {
      const item = await requireInboxItem(database, id);
      if (item.status === 'processed')
        throw new ActionError(
          'Processed items cannot be returned to the active Inbox.',
        );
      const status = archived ? 'archived' : 'unprocessed';
      if (item.status !== status)
        await database.inboxItems.put({
          ...item,
          status,
          updatedAt: new Date().toISOString(),
        });
    });
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The Inbox item could not be updated. Please try again.',
      cause,
    );
  }
}

export async function deleteInboxItem(
  database: OrbitDatabase,
  id: string,
): Promise<void> {
  try {
    await database.inboxItems.delete(id);
  } catch (cause) {
    throw new PersistenceError(
      'The Inbox item could not be deleted. Please try again.',
      cause,
    );
  }
}

export async function convertInboxItem(
  database: OrbitDatabase,
  id: string,
  draft: TaskDraft,
): Promise<void> {
  try {
    await database.transaction(
      'rw',
      database.inboxItems,
      database.tasks,
      database.projects,
      async () => {
        const item = await requireInboxItem(database, id);
        if (item.status !== 'unprocessed')
          throw new ActionError(
            'This item has already been handled. No duplicate task was created.',
          );
        await createTask(database, draft);
        await database.inboxItems.put({
          ...item,
          status: 'processed',
          updatedAt: new Date().toISOString(),
        });
      },
    );
  } catch (cause) {
    if (cause instanceof ActionError) throw cause;
    throw new PersistenceError(
      'The Inbox item could not be converted. Its original text is still in your Inbox.',
      cause,
    );
  }
}
