import { useCallback, useState, type ReactNode } from 'react';
import { useDatabase } from '../../app/providers/storage-context';
import { updateTask } from '../../db/repositories/tasks';
import type { Task, TaskDraft } from '../../types/domain';
import { TaskEditor } from './TaskEditor';
import { taskChanges } from './task-form';
import { TaskEditorContext, type OpenTaskEditor } from './task-editor-context';
import { useMessages } from '../../i18n/language-context';
import { taskMessages } from './task-messages';

/** Own the draft outside rows that can move, disappear or fail to reload. */
export function TaskEditorScope({ children }: { children: ReactNode }) {
  const db = useDatabase();
  const [editing, setEditing] = useState<{
    task: Task;
    onUpdated: ((draft: TaskDraft) => void) | undefined;
  } | null>(null);
  const t = useMessages(taskMessages);
  const open = useCallback<OpenTaskEditor>(
    (task, onUpdated) => setEditing({ task, onUpdated }),
    [],
  );
  return (
    <TaskEditorContext value={open}>
      {children}
      {editing && (
        <TaskEditor
          title={t.edit}
          initial={editing.task}
          onClose={() => setEditing(null)}
          onSubmit={async (draft) => {
            await updateTask(
              db,
              editing.task.id,
              taskChanges(editing.task, draft),
            );
            editing.onUpdated?.(draft);
          }}
        />
      )}
    </TaskEditorContext>
  );
}
