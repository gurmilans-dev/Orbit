import type { InboxItem, TaskDraft } from '../../types/domain';

export function inboxTaskDraft(item: InboxItem, day: string): TaskDraft {
  const title = (item.content.split(/\r?\n/)[0] ?? item.content).slice(0, 200);
  return {
    title,
    ...(item.content !== title ? { description: item.content } : {}),
    scheduledDate: day,
    priority: 'none',
  };
}

export function inboxExcerpt(content: string): string {
  return content.length > 160 ? `${content.slice(0, 160)}…` : content;
}
