import { Button } from '../../components/ui/Button';
import { useMessages } from '../../i18n/language-context';
import { appointmentMessages } from './appointment-messages';
import type { EventFormValues } from './event-form';
import { ReminderFields } from './ReminderFields';

export function AppointmentExtrasFields({
  values,
  onChange,
}: {
  values: EventFormValues;
  onChange: (values: EventFormValues) => void;
}) {
  const t = useMessages(appointmentMessages);
  return (
    <div className="appointment-extras">
      <details>
        <summary>
          {t.resources}
          {values.meetingUrl || values.links.length
            ? ` (${values.links.length + Number(Boolean(values.meetingUrl))})`
            : ''}
        </summary>
        <label className="form-field">
          {t.meeting}
          <input
            type="url"
            placeholder="https://"
            maxLength={2048}
            value={values.meetingUrl}
            onChange={(e) =>
              onChange({ ...values, meetingUrl: e.target.value })
            }
          />
        </label>
        {values.links.map((link, index) => (
          <fieldset key={link.id} className="appointment-field-row">
            <legend>
              {t.links} {index + 1}
            </legend>
            <label className="form-field">
              {t.label}
              <input
                required
                maxLength={100}
                value={link.label}
                onChange={(e) =>
                  onChange({
                    ...values,
                    links: values.links.map((item) =>
                      item.id === link.id
                        ? { ...item, label: e.target.value }
                        : item,
                    ),
                  })
                }
              />
            </label>
            <label className="form-field">
              {t.url}
              <input
                required
                type="url"
                maxLength={2048}
                value={link.url}
                onChange={(e) =>
                  onChange({
                    ...values,
                    links: values.links.map((item) =>
                      item.id === link.id
                        ? { ...item, url: e.target.value }
                        : item,
                    ),
                  })
                }
              />
            </label>
            <Button
              onClick={() =>
                onChange({
                  ...values,
                  links: values.links.filter((item) => item.id !== link.id),
                })
              }
              aria-label={`${t.remove}: ${t.links} ${index + 1}`}
            >
              {t.remove}
            </Button>
          </fieldset>
        ))}
        <Button
          disabled={values.links.length >= 10}
          onClick={() =>
            onChange({
              ...values,
              links: [
                ...values.links,
                { id: crypto.randomUUID(), label: '', url: '' },
              ],
            })
          }
        >
          {t.addLink}
        </Button>
      </details>
      <details>
        <summary>
          {t.contacts}
          {values.contacts.length ? ` (${values.contacts.length})` : ''}
        </summary>
        {values.contacts.map((contact, index) => (
          <fieldset key={contact.id} className="appointment-field-row">
            <legend>
              {t.contacts} {index + 1}
            </legend>
            <label className="form-field">
              {t.name}
              <input
                maxLength={100}
                value={contact.name ?? ''}
                onChange={(e) =>
                  onChange({
                    ...values,
                    contacts: values.contacts.map((item) =>
                      item.id === contact.id
                        ? { ...item, name: e.target.value }
                        : item,
                    ),
                  })
                }
              />
            </label>
            <label className="form-field">
              {t.email}
              <input
                required
                type="email"
                maxLength={254}
                value={contact.email}
                onChange={(e) =>
                  onChange({
                    ...values,
                    contacts: values.contacts.map((item) =>
                      item.id === contact.id
                        ? { ...item, email: e.target.value }
                        : item,
                    ),
                  })
                }
              />
            </label>
            <Button
              onClick={() =>
                onChange({
                  ...values,
                  contacts: values.contacts.filter(
                    (item) => item.id !== contact.id,
                  ),
                })
              }
              aria-label={`${t.remove}: ${t.contacts} ${index + 1}`}
            >
              {t.remove}
            </Button>
          </fieldset>
        ))}
        <Button
          disabled={values.contacts.length >= 10}
          onClick={() =>
            onChange({
              ...values,
              contacts: [
                ...values.contacts,
                { id: crypto.randomUUID(), email: '' },
              ],
            })
          }
        >
          {t.addContact}
        </Button>
      </details>
      <details>
        <summary>
          {t.reminders}
          {values.reminders.length ? ` (${values.reminders.length})` : ''}
        </summary>
        <p className="field-help">{t.reminderHelp}</p>
        {values.reminders.map((reminder, index) => (
          <ReminderFields
            key={reminder.id}
            reminder={reminder}
            index={index}
            reminders={values.reminders}
            onChange={(minutesBefore) =>
              onChange({
                ...values,
                reminders: values.reminders.map((item) =>
                  item.id === reminder.id ? { ...item, minutesBefore } : item,
                ),
              })
            }
            onRemove={() =>
              onChange({
                ...values,
                reminders: values.reminders.filter(
                  (item) => item.id !== reminder.id,
                ),
              })
            }
          />
        ))}
        <Button
          disabled={values.reminders.length >= 3}
          onClick={() => {
            const minutesBefore =
              [15, 60, 1440, 30, 0].find(
                (n) => !values.reminders.some((r) => r.minutesBefore === n),
              ) ?? 15;
            onChange({
              ...values,
              reminders: [
                ...values.reminders,
                { id: crypto.randomUUID(), minutesBefore },
              ],
            });
          }}
        >
          {t.addReminder}
        </Button>
      </details>
    </div>
  );
}
