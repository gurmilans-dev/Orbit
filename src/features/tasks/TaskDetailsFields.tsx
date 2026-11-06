import { useId } from 'react';
import type { TaskFormValues } from './task-form';
import { useMessages } from '../../i18n/language-context';
import { commonMessages } from '../../i18n/common';
import { taskMessages } from './task-messages';

export function TaskDetailsFields({
  values,
  onChange,
}: {
  values: TaskFormValues;
  onChange: (key: keyof TaskFormValues, value: string) => void;
}) {
  const id = useId();
  const t = useMessages(taskMessages);
  const common = useMessages(commonMessages);
  return (
    <div className="form-grid">
      <div className="form-field field-wide">
        <label htmlFor={`${id}-description`}>{common.description}</label>
        <textarea
          id={`${id}-description`}
          value={values.description}
          onChange={(event) => onChange('description', event.target.value)}
          maxLength={10_000}
          rows={3}
        />
      </div>
      <div className="form-field">
        <label htmlFor={`${id}-scheduled`}>{t.scheduledDate}</label>
        <input
          id={`${id}-scheduled`}
          type="date"
          value={values.scheduledDate}
          onChange={(event) => onChange('scheduledDate', event.target.value)}
          aria-describedby={`${id}-schedule-help`}
        />
        <span id={`${id}-schedule-help`} className="field-help">
          {t.scheduledHelp}
        </span>
      </div>
      <div className="form-field">
        <label htmlFor={`${id}-due`}>{t.dueDate}</label>
        <input
          id={`${id}-due`}
          type="date"
          value={values.dueDate}
          onChange={(event) => onChange('dueDate', event.target.value)}
        />
      </div>
      <div className="form-field">
        <label htmlFor={`${id}-priority`}>{t.priority}</label>
        <select
          id={`${id}-priority`}
          value={values.priority}
          onChange={(event) => onChange('priority', event.target.value)}
        >
          {(['none', 'low', 'medium', 'high'] as const).map((priority) => (
            <option key={priority} value={priority}>
              {t.priorities[priority]}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
