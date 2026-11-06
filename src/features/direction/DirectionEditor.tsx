import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import {
  goalDraftSchema,
  projectDraftSchema,
  type Goal,
  type GoalDraft,
  type ProjectDraft,
} from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { useAction } from '../../lib/use-action';
import { workStatusLabel } from './direction-rules';
import { useMessages } from '../../i18n/language-context';
import { commonMessages } from '../../i18n/common';
import { directionMessages } from './direction-messages';

type Props = { editing?: boolean; onClose: () => void } & (
  | {
      kind: 'goal';
      initial?: GoalDraft;
      onSubmit: (draft: GoalDraft) => Promise<unknown>;
    }
  | {
      kind: 'project';
      initial?: ProjectDraft;
      goals: Goal[];
      onSubmit: (draft: ProjectDraft) => Promise<unknown>;
    }
);

export function DirectionEditor(props: Props) {
  const [seed] = useState(() => ({
    title: props.initial?.title ?? '',
    description: props.initial?.description ?? '',
    horizon: props.kind === 'goal' ? (props.initial?.horizon ?? '') : '',
    targetDate: props.kind === 'goal' ? (props.initial?.targetDate ?? '') : '',
    goalId: props.kind === 'project' ? (props.initial?.goalId ?? '') : '',
  }));
  const [values, setValues] = useState(seed);
  const [discard, setDiscard] = useState(false);
  const action = useAction();
  const id = useId();
  const t = useMessages(directionMessages);
  const common = useMessages(commonMessages);
  const error = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (action.error) error.current?.focus();
  }, [action.error]);
  const close = () => {
    if (JSON.stringify(values) !== JSON.stringify(seed)) setDiscard(true);
    else props.onClose();
  };
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    if (
      await action.run(async () => {
        const common = {
          title: values.title,
          description: values.description || undefined,
        };
        if (props.kind === 'goal')
          await props.onSubmit(
            goalDraftSchema.parse({
              ...common,
              horizon: values.horizon || undefined,
              targetDate: values.targetDate || undefined,
            }),
          );
        else
          await props.onSubmit(
            projectDraftSchema.parse({
              ...common,
              goalId: values.goalId || undefined,
            }),
          );
      })
    )
      props.onClose();
  }
  const title = (props.editing ? t.edit : t.create)[props.kind];
  return (
    <Dialog title={title} onClose={close} busy={action.pending}>
      <form
        onSubmit={(event) => {
          void submit(event);
        }}
        noValidate
        aria-busy={action.pending}
        aria-describedby={action.error ? `${id}-error` : undefined}
      >
        <fieldset disabled={action.pending}>
          <label className="form-field">
            {common.title}
            <input
              data-autofocus
              maxLength={200}
              value={values.title}
              onChange={(event) =>
                setValues({ ...values, title: event.target.value })
              }
              aria-invalid={Boolean(action.error) && !values.title.trim()}
            />
          </label>
          <div className="form-field">
            <label htmlFor={`${id}-description`}>{common.description}</label>
            <textarea
              id={`${id}-description`}
              rows={3}
              maxLength={10000}
              value={values.description}
              onChange={(event) =>
                setValues({ ...values, description: event.target.value })
              }
            />
          </div>
          {props.kind === 'goal' ? (
            <>
              <label className="form-field">
                {t.timeHorizon}
                <select
                  value={values.horizon}
                  onChange={(event) =>
                    setValues({ ...values, horizon: event.target.value })
                  }
                >
                  <option value="">{t.noHorizonOption}</option>
                  <option value="short-term">{t.shortTerm}</option>
                  <option value="long-term">{t.longTerm}</option>
                </select>
              </label>
              <div className="form-field">
                <label htmlFor={`${id}-target`}>{t.targetDate}</label>
                <input
                  id={`${id}-target`}
                  aria-describedby={`${id}-target-help`}
                  type="date"
                  min="0001-01-01"
                  max="9999-12-31"
                  value={values.targetDate}
                  onChange={(event) =>
                    setValues({ ...values, targetDate: event.target.value })
                  }
                />
                <span id={`${id}-target-help`} className="field-help">
                  {t.targetHelp}
                </span>
              </div>
              <p className="field-help">{t.goalStandsAlone}</p>
            </>
          ) : (
            <div className="form-field">
              <label htmlFor={`${id}-goal`}>{t.goal}</label>
              <select
                id={`${id}-goal`}
                aria-describedby={`${id}-goal-help`}
                value={values.goalId}
                onChange={(event) =>
                  setValues({ ...values, goalId: event.target.value })
                }
              >
                <option value="">{t.noGoalOption}</option>
                {props.goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title} · {workStatusLabel(goal.status, true)}
                  </option>
                ))}
              </select>
              <span id={`${id}-goal-help`} className="field-help">
                {t.goalHelp}
              </span>
            </div>
          )}
        </fieldset>
        {action.error && (
          <p
            ref={error}
            tabIndex={-1}
            id={`${id}-error`}
            className="form-error"
            role="alert"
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
                disabled={action.pending}
                className="button-danger"
                onClick={props.onClose}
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
          <Button variant="primary" type="submit" disabled={action.pending}>
            {action.pending
              ? common.saving
              : props.editing
                ? common.saveChanges
                : title}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
