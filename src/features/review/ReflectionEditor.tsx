import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { useAction } from '../../lib/use-action';
import { formatCalendarDate } from '../../lib/dates';
import type { WeeklyReview, WeeklyReviewDraft } from '../../types/domain';
import { commonMessages } from '../../i18n/common';
import { useMessages } from '../../i18n/language-context';
import { reviewMessages } from './review-messages';

export function ReflectionEditor({
  week,
  initial,
  onSubmit,
  onClose,
}: {
  week: string;
  initial?: WeeklyReview | undefined;
  onSubmit: (draft: WeeklyReviewDraft) => Promise<unknown>;
  onClose: () => void;
}) {
  const [seed] = useState(() => ({
    wins: initial?.wins ?? '',
    challenges: initial?.challenges ?? '',
    nextFocus: initial?.nextFocus ?? '',
  }));
  const [values, setValues] = useState(seed);
  const [discard, setDiscard] = useState(false);
  const action = useAction();
  const id = useId();
  const t = useMessages(reviewMessages);
  const common = useMessages(commonMessages);
  const error = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (action.error) error.current?.focus();
  }, [action.error]);
  const close = () => {
    if (JSON.stringify(values) !== JSON.stringify(seed)) setDiscard(true);
    else onClose();
  };
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      await action.run(() =>
        onSubmit({
          weekStartDate: week,
          wins: values.wins || undefined,
          challenges: values.challenges || undefined,
          nextFocus: values.nextFocus || undefined,
        }),
      )
    )
      onClose();
  }
  return (
    <Dialog title={t.editorTitle} onClose={close} busy={action.pending}>
      <form
        onSubmit={(event) => {
          void submit(event);
        }}
        noValidate
        aria-busy={action.pending}
        aria-describedby={action.error ? `${id}-error` : undefined}
      >
        <p className="dialog-description">
          {t.editorIntro(
            formatCalendarDate(week, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            }),
          )}
        </p>
        <fieldset disabled={action.pending}>
          <div className="form-field">
            <label htmlFor={`${id}-wins`}>{t.wins}</label>
            <textarea
              id={`${id}-wins`}
              data-autofocus
              maxLength={10000}
              rows={3}
              value={values.wins}
              onChange={(event) =>
                setValues({ ...values, wins: event.target.value })
              }
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${id}-challenges`}>{t.challenges}</label>
            <textarea
              id={`${id}-challenges`}
              maxLength={10000}
              rows={3}
              value={values.challenges}
              onChange={(event) =>
                setValues({ ...values, challenges: event.target.value })
              }
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${id}-nextFocus`}>{t.nextFocusQuestion}</label>
            <textarea
              id={`${id}-nextFocus`}
              maxLength={10000}
              rows={3}
              value={values.nextFocus}
              onChange={(event) =>
                setValues({ ...values, nextFocus: event.target.value })
              }
            />
          </div>
        </fieldset>
        {action.error && (
          <p
            ref={error}
            id={`${id}-error`}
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
                disabled={action.pending}
                className="button-danger"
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
            {action.pending ? common.saving : t.saveReflection}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
