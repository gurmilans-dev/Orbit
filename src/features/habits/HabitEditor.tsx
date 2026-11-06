import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { useAction } from '../../lib/use-action';
import {
  habitDraftSchema,
  type HabitDraft,
  type HabitSchedule,
  type IsoWeekday,
} from '../../types/domain';
import { weekdays } from './habit-rules';
import { commonMessages } from '../../i18n/common';
import { useMessages } from '../../i18n/language-context';
import { habitMessages } from './habit-messages';

export function HabitEditor({
  initial,
  onSubmit,
  onClose,
}: {
  initial?: HabitDraft;
  onSubmit: (draft: HabitDraft) => Promise<unknown>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [kind, setKind] = useState<HabitSchedule['kind']>(
    initial?.schedule.kind ?? 'daily',
  );
  const [days, setDays] = useState<IsoWeekday[]>(
    initial?.schedule.kind === 'specific_weekdays' ? initial.schedule.days : [],
  );
  const [target, setTarget] = useState(
    initial?.schedule.kind === 'weekly_target'
      ? String(initial.schedule.target)
      : '4',
  );
  const [discard, setDiscard] = useState(false);
  const action = useAction();
  const id = useId();
  const t = useMessages(habitMessages);
  const common = useMessages(commonMessages);
  const error = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (action.error) error.current?.focus();
  }, [action.error]);
  const schedule =
    kind === 'daily'
      ? { kind }
      : kind === 'specific_weekdays'
        ? { kind, days }
        : { kind, target: Number(target) };
  const values = { title, description: description || undefined, schedule };
  const dirty =
    JSON.stringify(values) !==
    JSON.stringify({
      title: initial?.title ?? '',
      description: initial?.description || undefined,
      schedule: initial?.schedule ?? { kind: 'daily' },
    });
  const close = () => {
    if (dirty) setDiscard(true);
    else onClose();
  };
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await action.run(() => onSubmit(habitDraftSchema.parse(values))))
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
      >
        <fieldset disabled={action.pending} className="habit-form-fields">
          <label className="form-field" htmlFor={`${id}-title`}>
            {common.title}
          </label>
          <input
            id={`${id}-title`}
            data-autofocus
            value={title}
            maxLength={200}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={Boolean(action.error) && !title.trim()}
            aria-describedby={
              action.error && !title.trim() ? `${id}-error` : undefined
            }
          />
          <label className="form-field" htmlFor={`${id}-description`}>
            {common.description}
          </label>
          <textarea
            id={`${id}-description`}
            rows={3}
            maxLength={10_000}
            value={description}
            aria-describedby={`${id}-description-help`}
            onChange={(event) => setDescription(event.target.value)}
          />
          <span id={`${id}-description-help`} className="field-help">
            {t.optional}
          </span>
          <label className="form-field" htmlFor={`${id}-frequency`}>
            {t.frequency}
          </label>
          <select
            id={`${id}-frequency`}
            value={kind}
            onChange={(event) => {
              const value = event.target.value;
              if (
                value === 'daily' ||
                value === 'specific_weekdays' ||
                value === 'weekly_target'
              )
                setKind(value);
            }}
          >
            <option value="daily">{t.everyDay}</option>
            <option value="specific_weekdays">{t.specificWeekdays}</option>
            <option value="weekly_target">{t.daysPerWeek}</option>
          </select>
          {kind === 'specific_weekdays' && (
            <fieldset
              className="weekday-fields"
              aria-describedby={action.error ? `${id}-error` : undefined}
            >
              <legend className="field-label">{t.weekdaysLegend}</legend>
              <div className="weekday-options">
                {weekdays().map(({ day, name, short }) => (
                  <label key={day} className="weekday-option">
                    <input
                      type="checkbox"
                      aria-label={name}
                      checked={days.includes(day)}
                      onChange={(event) =>
                        setDays(
                          event.target.checked
                            ? [...days, day].sort((a, b) => a - b)
                            : days.filter((value) => value !== day),
                        )
                      }
                    />
                    <span>{short}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {kind === 'weekly_target' && (
            <div className="weekly-target-field">
              <label className="field-label" htmlFor={`${id}-target`}>
                {t.daysPerWeek}
              </label>
              <input
                id={`${id}-target`}
                type="number"
                min={1}
                max={7}
                step={1}
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                aria-invalid={
                  Boolean(action.error) &&
                  (Number(target) < 1 ||
                    Number(target) > 7 ||
                    !Number.isInteger(Number(target)))
                }
                aria-describedby={`${id}-target-help${action.error ? ` ${id}-error` : ''}`}
              />
              <p id={`${id}-target-help`} className="field-help">
                {t.targetHelp}
              </p>
            </div>
          )}
          {initial && (
            <p className="field-help reschedule-help">{t.rescheduleHelp}</p>
          )}
        </fieldset>
        {action.error && (
          <p
            id={`${id}-error`}
            ref={error}
            tabIndex={-1}
            role="alert"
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
          <Button type="submit" variant="primary" disabled={action.pending}>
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
