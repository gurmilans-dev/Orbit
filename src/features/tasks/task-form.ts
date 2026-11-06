import {
  taskDraftSchema,
  type TaskDraft,
  type TaskPatch,
} from '../../types/domain';

export interface TaskFormValues {
  title: string;
  description: string;
  scheduledDate: string;
  dueDate: string;
  priority: string;
}
export function taskFormValues(task: TaskDraft): TaskFormValues {
  return {
    title: task.title,
    description: task.description ?? '',
    scheduledDate: task.scheduledDate ?? '',
    dueDate: task.dueDate ?? '',
    priority: task.priority ?? 'none',
  };
}
export function parseTaskForm(
  values: TaskFormValues,
  projectId?: string,
): TaskDraft {
  return taskDraftSchema.parse({
    ...values,
    description: values.description || undefined,
    scheduledDate: values.scheduledDate || undefined,
    dueDate: values.dueDate || undefined,
    ...(projectId ? { projectId } : {}),
  });
}

export function taskChanges(before: TaskDraft, after: TaskDraft): TaskPatch {
  return {
    ...(before.projectId !== after.projectId
      ? { projectId: after.projectId }
      : {}),
    ...(before.title !== after.title ? { title: after.title } : {}),
    ...(before.description !== after.description
      ? { description: after.description }
      : {}),
    ...(before.scheduledDate !== after.scheduledDate
      ? { scheduledDate: after.scheduledDate }
      : {}),
    ...(before.dueDate !== after.dueDate ? { dueDate: after.dueDate } : {}),
    ...(before.priority !== after.priority ? { priority: after.priority } : {}),
  };
}
