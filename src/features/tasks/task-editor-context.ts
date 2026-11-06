import { createContext, useContext } from 'react';
import type { Task, TaskDraft } from '../../types/domain';

export type OpenTaskEditor = (
  task: Task,
  onUpdated?: (draft: TaskDraft) => void,
) => void;
export const TaskEditorContext = createContext<OpenTaskEditor | null>(null);

export function useTaskEditor() {
  const open = useContext(TaskEditorContext);
  if (!open) throw new Error('Task rows require a TaskEditorScope');
  return open;
}
