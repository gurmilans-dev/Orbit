import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import type { TaskDraft } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { useAction } from '../../lib/use-action';
import { parseTaskForm, taskFormValues } from './task-form';
import { TaskDetailsFields } from './TaskDetailsFields';
import { useDirectionData } from '../direction/use-direction-data';
import { workStatusLabel } from '../direction/direction-rules';
import { useMessages } from '../../i18n/language-context';
import { commonMessages } from '../../i18n/common';
import { taskMessages } from './task-messages';

export function TaskEditor({
  title,
  initial,
  submitLabel,
  onSubmit,
  onClose,
}: {
  title: string;
  initial: TaskDraft;
  submitLabel?: string;
  onSubmit: (draft: TaskDraft) => Promise<unknown>;
  onClose: () => void;
}) {
  const [values, setValues] = useState(() => taskFormValues(initial));
  const [projectId, setProjectId] = useState(initial.projectId ?? '');
  const direction = useDirectionData();
  const projects = direction.status === 'ready' ? direction.data.projects : [];
  const [discard, setDiscard] = useState(false);
  const action = useAction();
  const id = useId();
  const t = useMessages(taskMessages);
  const common = useMessages(commonMessages);
  const error = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (action.error) error.current?.focus();
  }, [action.error]);
  const dirty =
    JSON.stringify(values) !== JSON.stringify(taskFormValues(initial)) ||
    projectId !== (initial.projectId ?? '');
  const close = () => {
    if (dirty) setDiscard(true);
    else onClose();
  };
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    if (await action.run(() => onSubmit(parseTaskForm(values, projectId))))
      onClose();
  }
  return (
    <Dialog title={title} onClose={close} busy={action.pending}>
      <form
        onSubmit={(event) => {
          void submit(event);
        }}
        aria-busy={action.pending}
        aria-describedby={action.error ? `${id}-error` : undefined}
        noValidate
      >
        <fieldset disabled={action.pending}>
          <label className="form-field">
            {common.title}
            <input
              data-autofocus
              value={values.title}
              maxLength={200}
              onChange={(event) =>
                setValues({ ...values, title: event.target.value })
              }
              aria-invalid={Boolean(action.error) && !values.title.trim()}
              aria-describedby={action.error ? `${id}-error` : undefined}
            />
          </label>
          <TaskDetailsFields
            values={values}
            onChange={(key, value) => setValues({ ...values, [key]: value })}
          />
          <div className="form-field">
            <label htmlFor={`${id}-project`}>{t.project}</label>
            <select
              id={`${id}-project`}
              aria-describedby={`${id}-project-help`}
              value={projectId}
              disabled={direction.status !== 'ready'}
              onChange={(event) => setProjectId(event.target.value)}
            >
              <option value="">{t.noProject}</option>
              {projectId &&
                !projects.some((project) => project.id === projectId) && (
                  <option value={projectId}>{t.unavailableProject}</option>
                )}
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title} · {workStatusLabel(project.status)}
                </option>
              ))}
            </select>
            <span id={`${id}-project-help`} className="field-help">
              {t.projectHelp}
            </span>
          </div>
          {direction.status === 'loading' && (
            <p className="field-help">{t.loadingProjects}</p>
          )}
          {direction.status === 'error' && (
            <div role="alert">
              <p className="form-error">{t.projectsFailed}</p>
              <Button onClick={direction.retry}>{t.retryProjects}</Button>
            </div>
          )}
          <p className="field-help reschedule-help">{t.rescheduleHelp}</p>
        </fieldset>
        {action.error && (
          <p
            ref={error}
            tabIndex={-1}
            role="alert"
            className="form-error"
            id={`${id}-error`}
          >
            {action.error}
          </p>
        )}
        {discard && (
          <div className="discard-notice">
            <p>{common.discardPrompt}</p>
            <div className="inline-actions">
              <Button
                disabled={action.pending}
                onClick={() => setDiscard(false)}
              >
                {common.keepEditing}
              </Button>
              <Button
                className="button-danger"
                disabled={action.pending}
                onClick={onClose}
              >
                {common.discardChanges}
              </Button>
            </div>
          </div>
        )}
        <div className="dialog-actions">
          <Button disabled={action.pending} onClick={close}>
            {common.cancel}
          </Button>
          <Button type="submit" variant="primary" disabled={action.pending}>
            {action.pending
              ? common.saving
              : (submitLabel ?? common.saveChanges)}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
