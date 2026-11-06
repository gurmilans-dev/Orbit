import { useEffect, useId, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { Button } from './Button';
import { defineMessages } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';

const messages = defineMessages(
  { choose: 'Choose date' },
  { choose: 'Scegli data' },
);

/** A named calendar control with a native date field available on demand. */
export function DateJump({
  label,
  value,
  max = '9999-12-26',
  onChange,
}: {
  label: string;
  value: string;
  max?: string;
  onChange: (date: string) => void;
}) {
  const t = useMessages(messages);
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
  return (
    <div
      ref={root}
      className="date-jump"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <Button
        ref={trigger}
        variant="ghost"
        className="icon-button"
        icon={CalendarDays}
        aria-label={t.choose}
        title={t.choose}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      />
      <div id={id} className="date-jump-panel" hidden={!open}>
        <label className="form-field">
          {label}
          <input
            type="date"
            min="0001-01-01"
            max={max}
            value={value}
            onChange={(event) => {
              if (event.target.value) onChange(event.target.value);
            }}
          />
        </label>
      </div>
    </div>
  );
}
