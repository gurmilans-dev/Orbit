import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { useDatabase } from '../../app/providers/storage-context';
import { captureInboxItem } from '../../db/repositories/inbox';
import { useAction } from '../../lib/use-action';
import { commonMessages } from '../../i18n/common';
import { useMessages } from '../../i18n/language-context';
import { inboxMessages } from './inbox-messages';

export function QuickCapture({
  autoFocus = false,
  onDraftChange,
}: {
  autoFocus?: boolean;
  onDraftChange?: (hasDraft: boolean) => void;
} = {}) {
  const db = useDatabase();
  const id = useId();
  const [content, setContent] = useState('');
  const [feedback, setFeedback] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const action = useAction();
  const t = useMessages(inboxMessages);
  const common = useMessages(commonMessages);
  useEffect(() => {
    if (!action.pending && feedback) input.current?.focus();
  }, [action.pending, feedback]);
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback('');
    if (await action.run(() => captureInboxItem(db, content))) {
      setContent('');
      onDraftChange?.(false);
      setFeedback(t.added);
    }
  }
  return (
    <form
      ref={form}
      className="quick-capture"
      aria-label={t.captureForm}
      onSubmit={(event) => {
        void submit(event);
      }}
      noValidate
      aria-busy={action.pending}
    >
      <fieldset disabled={action.pending}>
        <label className="field-label" htmlFor={id}>
          {t.captureLabel}
        </label>
        <textarea
          ref={input}
          id={id}
          value={content}
          rows={3}
          maxLength={10_000}
          placeholder={t.placeholder}
          data-autofocus={autoFocus ? true : undefined}
          onChange={(event) => {
            setContent(event.target.value);
            onDraftChange?.(event.target.value.trim().length > 0);
          }}
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
              event.preventDefault();
              form.current?.requestSubmit();
            }
          }}
          aria-invalid={Boolean(action.error)}
          aria-describedby={`${id}-hint`}
        />
        <div className="capture-actions">
          <span id={`${id}-hint`} className="field-help">
            {t.shortcut}
          </span>
          <Button type="submit" variant="primary">
            {action.pending ? common.saving : t.add}
          </Button>
        </div>
      </fieldset>
      {action.error && (
        <p role="alert" className="form-error">
          {action.error}
        </p>
      )}
      {feedback && (
        <p role="status" className="form-feedback">
          {feedback}
        </p>
      )}
    </form>
  );
}
