import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';
import { commonMessages } from '../../i18n/common';
import { useMessages } from '../../i18n/language-context';

export function Dialog({
  title,
  children,
  onClose,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const common = useMessages(commonMessages);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog?.showModal();
    const touchLayout =
      window.matchMedia?.('(max-width: 767px), (pointer: coarse)').matches ??
      false;
    dialog
      ?.querySelector<HTMLElement>(
        touchLayout ? '.dialog-header h2' : '[data-autofocus]',
      )
      ?.focus({ preventScroll: true });
    return () => {
      dialog?.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
      else document.querySelector<HTMLElement>('main h1')?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="app-dialog"
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <header className="dialog-header">
        <h2 id={id} tabIndex={-1}>
          {title}
        </h2>
        <Button
          className="icon-button"
          variant="ghost"
          aria-label={common.closeDialog}
          disabled={busy}
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </Button>
      </header>
      {children}
    </dialog>
  );
}
