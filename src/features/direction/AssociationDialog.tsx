import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { useAction } from '../../lib/use-action';
import { ActionError } from '../../lib/action-errors';
import { useMessages } from '../../i18n/language-context';
import { commonMessages } from '../../i18n/common';
import { directionMessages } from './direction-messages';

export function AssociationDialog({
  kind,
  options,
  onSubmit,
  onClose,
}: {
  kind: 'project' | 'task';
  options: Array<{ id: string; label: string }>;
  onSubmit: (id: string) => Promise<unknown>;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState('');
  const [discard, setDiscard] = useState(false);
  const action = useAction();
  const t = useMessages(directionMessages);
  const common = useMessages(commonMessages);
  const error = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (action.error) error.current?.focus();
  }, [action.error]);
  const close = () => {
    if (selected) setDiscard(true);
    else onClose();
  };
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      await action.run(async () => {
        if (!options.some((option) => option.id === selected))
          throw new ActionError(`Choose an existing ${kind}.`);
        await onSubmit(selected);
      })
    )
      onClose();
  }
  return (
    <Dialog
      title={t.associateTitle(kind)}
      onClose={close}
      busy={action.pending}
    >
      <p className="section-help">{t.associateHelp(kind)}</p>
      <form
        onSubmit={(event) => {
          void submit(event);
        }}
        aria-busy={action.pending}
      >
        <label className="form-field">
          {t.associateField[kind]}
          <select
            data-autofocus
            disabled={action.pending}
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
          >
            <option value="">{t.choose(kind)}</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {!options.length && (
          <p className="compact-empty">{t.noneToAssociate(kind)}</p>
        )}
        {action.error && (
          <p ref={error} tabIndex={-1} role="alert" className="form-error">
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
              <Button disabled={action.pending} onClick={onClose}>
                {common.discardChanges}
              </Button>
            </div>
          </div>
        )}
        <div className="dialog-actions">
          <Button disabled={action.pending} onClick={close}>
            {common.cancel}
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={action.pending || !options.length}
          >
            {action.pending ? t.associating : t.associate(kind)}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
