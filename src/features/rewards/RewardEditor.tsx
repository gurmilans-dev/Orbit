import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { useAction } from '../../lib/use-action';
import { ActionError } from '../../lib/action-errors';
import {
  rewardDraftSchema,
  type Reward,
  type RewardDraft,
} from '../../types/domain';
import { workStatusLabel } from '../direction/direction-rules';
import type { RewardData } from '../../db/repositories/rewards';
import { commonMessages } from '../../i18n/common';
import { useMessages } from '../../i18n/language-context';
import { rewardMessages } from './reward-messages';

export function RewardEditor({
  initial,
  sources,
  onSubmit,
  onClose,
}: {
  initial?: Reward | undefined;
  sources: RewardData;
  onSubmit: (draft: RewardDraft) => Promise<unknown>;
  onClose: () => void;
}) {
  const [seed] = useState(() => ({
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    kind: initial?.condition.kind ?? 'habit_weekly',
    sourceId: initial?.condition.sourceId ?? '',
    target:
      initial?.condition.kind === 'habit_weekly'
        ? String(initial.condition.target)
        : '4',
  }));
  const [values, setValues] = useState(seed);
  const [discard, setDiscard] = useState(false);
  const action = useAction();
  const id = useId();
  const t = useMessages(rewardMessages);
  const common = useMessages(commonMessages);
  const error = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (action.error) error.current?.focus();
  }, [action.error]);
  const close = () => {
    if (JSON.stringify(values) !== JSON.stringify(seed)) setDiscard(true);
    else onClose();
  };
  const choices =
    values.kind === 'habit_weekly'
      ? sources.habits
      : values.kind === 'goal_achieved'
        ? sources.goals
        : sources.projects;
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      await action.run(async () => {
        if (!values.sourceId)
          throw new ActionError(
            'Choose an existing habit, goal or project for this reward.',
          );
        const draft = rewardDraftSchema.parse({
          title: values.title,
          description: values.description || undefined,
          condition: {
            kind: values.kind,
            sourceId: values.sourceId,
            ...(values.kind === 'habit_weekly'
              ? { target: Number(values.target) }
              : {}),
          },
        });
        await onSubmit(draft);
      })
    )
      onClose();
  }
  return (
    <Dialog
      title={initial ? t.edit : t.create}
      onClose={close}
      busy={action.pending}
    >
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
              aria-invalid={Boolean(action.error) && !values.title.trim()}
              onChange={(event) =>
                setValues({ ...values, title: event.target.value })
              }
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
          <label className="form-field">
            {t.conditionType}
            <select
              value={values.kind}
              onChange={(event) => {
                const kind = event.target.value;
                if (
                  kind === 'habit_weekly' ||
                  kind === 'goal_achieved' ||
                  kind === 'project_completed'
                )
                  setValues({ ...values, kind, sourceId: '' });
              }}
            >
              {(
                ['habit_weekly', 'goal_achieved', 'project_completed'] as const
              ).map((kind) => (
                <option key={kind} value={kind}>
                  {t.conditionKinds[kind]}
                </option>
              ))}
            </select>
          </label>
          <div className="form-field">
            <label htmlFor={`${id}-source`}>{t.sourceField[values.kind]}</label>
            <select
              id={`${id}-source`}
              aria-describedby={`${id}-source-help`}
              value={values.sourceId}
              aria-invalid={Boolean(action.error) && !values.sourceId}
              onChange={(event) =>
                setValues({ ...values, sourceId: event.target.value })
              }
            >
              <option value="">{t.chooseItem}</option>
              {choices.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} ·{' '}
                  {values.kind === 'habit_weekly'
                    ? item.status === 'active'
                      ? t.habitActive
                      : t.habitArchived
                    : workStatusLabel(
                        item.status,
                        values.kind === 'goal_achieved',
                      )}
                </option>
              ))}
            </select>
            <p id={`${id}-source-help`} className="field-help">
              {choices.length ? t.archivedSourcesHelp : t.noSourcesHelp}
            </p>
          </div>
          {values.kind === 'habit_weekly' && (
            <label className="form-field">
              {t.daysPerWeek}
              <select
                value={values.target}
                onChange={(event) =>
                  setValues({ ...values, target: event.target.value })
                }
              >
                {[1, 2, 3, 4, 5, 6, 7].map((number) => (
                  <option key={number} value={number}>
                    {t.days(number)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </fieldset>
        <p className="field-help">{t.editorHelp}</p>
        {action.error && (
          <p
            ref={error}
            id={`${id}-error`}
            role="alert"
            tabIndex={-1}
            className="form-error"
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
          <Button variant="primary" type="submit" disabled={action.pending}>
            {action.pending
              ? common.saving
              : initial
                ? common.saveChanges
                : t.create}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
