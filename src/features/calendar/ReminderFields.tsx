import { useId, useState } from 'react';
import type { EventReminder } from '../../../shared/appointments';
import {
  maxReminderMinutes,
  reminderMinutes,
  reminderQuantity,
  reminderUnitMinutes,
} from '../../../shared/reminders';
import { Button } from '../../components/ui/Button';
import { useMessages } from '../../i18n/language-context';
import { appointmentMessages } from './appointment-messages';

const presets = [0, 15, 30, 60, 1440];

export function ReminderFields({
  reminder,
  index,
  reminders,
  onChange,
  onRemove,
}: {
  reminder: EventReminder;
  index: number;
  reminders: EventReminder[];
  onChange: (minutes: number) => void;
  onRemove: () => void;
}) {
  const t = useMessages(appointmentMessages);
  const id = useId();
  const [selection, setSelection] = useState(() =>
    presets.includes(reminder.minutesBefore)
      ? String(reminder.minutesBefore)
      : 'custom',
  );
  const [custom, setCustom] = useState(() =>
    reminderQuantity(reminder.minutesBefore),
  );
  const invalid =
    selection === 'custom' &&
    Number.isNaN(reminderMinutes(custom.quantity, custom.unit));
  const duplicate = reminders.some(
    (other) =>
      other.id !== reminder.id &&
      other.minutesBefore === reminder.minutesBefore,
  );
  const error = invalid
    ? t.reminderInvalid
    : duplicate
      ? t.reminderDuplicate
      : '';
  const labels = [
    t.atStart,
    t.minutes(15),
    t.minutes(30),
    t.hours(1),
    t.days(1),
  ];
  function changeCustom(next: typeof custom) {
    setCustom(next);
    onChange(reminderMinutes(next.quantity, next.unit));
  }
  return (
    <fieldset
      className="appointment-field-row reminder-fields"
      onFocus={(event) => {
        const field = event.target;
        if (
          field instanceof HTMLInputElement ||
          field instanceof HTMLSelectElement ||
          field instanceof HTMLButtonElement
        )
          field.scrollIntoView({ block: 'nearest' });
      }}
    >
      <legend>
        {t.reminders} {index + 1}
      </legend>
      <label className="form-field">
        {t.reminderTiming}
        <select
          value={selection}
          aria-invalid={duplicate || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => {
            const next = event.target.value;
            setSelection(next);
            onChange(
              next === 'custom'
                ? reminderMinutes(custom.quantity, custom.unit)
                : Number(next),
            );
          }}
        >
          {presets.map((minutes, index) => (
            <option key={minutes} value={minutes}>
              {labels[index]}
            </option>
          ))}
          <option value="custom">{t.customReminder}</option>
        </select>
      </label>
      {selection === 'custom' && (
        <>
          <div className="reminder-custom-fields">
            <label className="form-field">
              {t.reminderQuantity}
              <input
                required
                type="number"
                inputMode="decimal"
                min={1 / reminderUnitMinutes[custom.unit]}
                max={maxReminderMinutes / reminderUnitMinutes[custom.unit]}
                step={custom.unit === 'minutes' ? 1 : 'any'}
                value={custom.quantity}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? `${id}-error` : `${id}-before`}
                onChange={(event) =>
                  changeCustom({ ...custom, quantity: event.target.value })
                }
              />
            </label>
            <label className="form-field">
              {t.reminderUnit}
              <select
                value={custom.unit}
                onChange={(event) => {
                  const unit = event.target.value;
                  if (unit === 'minutes' || unit === 'hours' || unit === 'days')
                    changeCustom({
                      ...custom,
                      unit,
                    });
                }}
              >
                <option value="minutes">{t.unitMinutes}</option>
                <option value="hours">{t.unitHours}</option>
                <option value="days">{t.unitDays}</option>
              </select>
            </label>
          </div>
          <p id={`${id}-before`} className="field-help">
            {t.beforeAppointment}
          </p>
        </>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="form-error">
          {error}
        </p>
      )}
      <Button
        onClick={onRemove}
        aria-label={`${t.remove}: ${t.reminders} ${index + 1}`}
      >
        {t.remove}
      </Button>
    </fieldset>
  );
}
