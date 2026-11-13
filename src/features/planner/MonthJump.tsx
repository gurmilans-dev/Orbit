import { useId, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { formatCalendarDate } from '../../lib/dates';
import { capitalize } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';
import { commonMessages } from '../../i18n/common';
import { plannerMessages } from './planner-messages';
import { dateInMonth } from './month-rules';

export function MonthJump({
  date,
  onChange,
}: {
  date: string;
  onChange: (date: string) => void;
}) {
  const t = useMessages(plannerMessages);
  const common = useMessages(commonMessages);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        className="icon-button"
        icon={CalendarDays}
        aria-label={t.chooseMonth}
        title={t.chooseMonth}
        onClick={() => setOpen(true)}
      />
      {open && (
        <MonthForm
          date={date}
          onChange={onChange}
          onClose={() => setOpen(false)}
          cancel={common.cancel}
        />
      )}
    </>
  );
}

function MonthForm({
  date,
  onChange,
  onClose,
  cancel,
}: {
  date: string;
  onChange: (date: string) => void;
  onClose: () => void;
  cancel: string;
}) {
  const t = useMessages(plannerMessages);
  const [month, setMonth] = useState(date.slice(5, 7));
  const monthId = useId();
  const [year, setYear] = useState(String(Number(date.slice(0, 4))));
  const [error, setError] = useState(false);
  return (
    <Dialog title={t.chooseMonth} onClose={onClose}>
      <form
        className="task-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          try {
            if (!/^\d{1,4}$/.test(year)) throw new RangeError();
            onChange(dateInMonth(date, Number(year), Number(month)));
            onClose();
          } catch {
            setError(true);
          }
        }}
      >
        <div className="form-field">
          <label htmlFor={monthId}>{t.monthLabel}</label>
          <select
            id={monthId}
            data-autofocus
            value={month}
            onChange={(event) => setMonth(event.target.value)}
          >
            {Array.from({ length: 12 }, (_, index) => {
              const value = String(index + 1).padStart(2, '0');
              return (
                <option key={value} value={value}>
                  {capitalize(
                    formatCalendarDate(`2000-${value}-01`, { month: 'long' }),
                  )}
                </option>
              );
            })}
          </select>
        </div>
        <label className="form-field">
          {t.year}
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max="9999"
            step="1"
            value={year}
            aria-invalid={error || undefined}
            onChange={(event) => setYear(event.target.value)}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {t.monthError}
          </p>
        )}
        <div className="dialog-actions">
          <Button type="button" onClick={onClose}>
            {cancel}
          </Button>
          <Button type="submit" variant="primary">
            {t.showMonth}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
