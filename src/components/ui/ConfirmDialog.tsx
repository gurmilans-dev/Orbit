import { useAction } from '../../lib/use-action';
import type { ReactNode } from 'react';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { commonMessages } from '../../i18n/common';
import { useMessages } from '../../i18n/language-context';
import { CircleCheck, TriangleAlert } from 'lucide-react';

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
  children,
  destructive = true,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
  children?: ReactNode;
  destructive?: boolean;
}) {
  const action = useAction();
  const common = useMessages(commonMessages);
  return (
    <Dialog title={title} onClose={onClose} busy={action.pending}>
      <div
        className="confirmation-content"
        role="region"
        aria-label={common.confirmationDetails}
        tabIndex={0}
      >
        <p className="dialog-description">{description}</p>
        {children}
      </div>
      {action.error && (
        <p role="alert" className="form-error">
          {action.error}
        </p>
      )}
      <div className="dialog-actions">
        <Button data-autofocus disabled={action.pending} onClick={onClose}>
          {common.cancel}
        </Button>
        <Button
          icon={destructive ? TriangleAlert : CircleCheck}
          variant={destructive ? 'secondary' : 'primary'}
          className={destructive ? 'button-danger' : ''}
          disabled={action.pending}
          onClick={() => {
            void action.run(onConfirm).then((success) => {
              if (success) onClose();
            });
          }}
        >
          {action.pending ? common.working : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
