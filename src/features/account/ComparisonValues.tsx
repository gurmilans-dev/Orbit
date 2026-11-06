import { useCallback } from 'react';
import { collections } from '../../../shared/contracts';
import { same } from '../../../shared/equality';
import { useDatabase } from '../../app/providers/storage-context';
import { useDatabaseQuery } from '../../lib/use-database-query';
import { useMessages } from '../../i18n/language-context';
import { dateLocale } from '../../i18n/active';
import { comparisonMessages } from './comparison-messages';
import { accountMessages } from './account-messages';

export function ComparisonValues({
  device,
  synced,
}: {
  device: Record<string, unknown> | null;
  synced: Record<string, unknown> | null;
}) {
  const db = useDatabase();
  const t = useMessages(comparisonMessages);
  const account = useMessages(accountMessages);
  const result = useDatabaseQuery(
    useCallback(async () => {
      const names = new Map<string, string>();
      for (const c of collections)
        for (const record of (await db.table(c).toArray()) as unknown[]) {
          if (
            typeof record === 'object' &&
            record &&
            'id' in record &&
            typeof record.id === 'string' &&
            'title' in record &&
            typeof record.title === 'string'
          )
            names.set(record.id, record.title);
        }
      return names;
    }, [db]),
  );
  const fields: Record<string, string> = t.fields;
  const values: Record<string, string> = t.values;
  const format = (value: unknown, key: string): string => {
    if (key === 'favorite') return value === true ? t.yes : t.no;
    if (value === undefined || value === null || value === '') return t.empty;
    if (Array.isArray(value))
      return value
        .map((v) => format(v, key === 'days' ? 'weekday' : key))
        .join(', ');
    if (typeof value === 'object') {
      const record = value as Record<string, unknown>;
      if (key === 'links')
        return [record.label, record.url]
          .filter((v) => typeof v === 'string')
          .join(' · ');
      if (key === 'contacts')
        return [record.name, record.email]
          .filter((v) => typeof v === 'string')
          .join(' · ');
      if (key === 'reminders')
        return typeof record.minutesBefore === 'number'
          ? String(record.minutesBefore)
          : t.empty;
      return [
        format(record.kind, 'kind'),
        record.sourceId ? format(record.sourceId, 'sourceId') : '',
        typeof record.target === 'number' ? String(record.target) : '',
        record.days ? format(record.days, 'days') : '',
      ]
        .filter(Boolean)
        .join(' · ');
    }
    if (typeof value === 'number' && key === 'weekday')
      return new Intl.DateTimeFormat(dateLocale(), {
        weekday: 'short',
        timeZone: 'UTC',
      }).format(new Date(Date.UTC(2026, 9, 18 + value)));
    if (typeof value !== 'string')
      return typeof value === 'number' ? String(value) : t.empty;
    if (key.endsWith('Id') || key === 'taskIds')
      return result.status === 'ready'
        ? (result.data.get(value) ?? t.linked)
        : t.linked;
    if (/At$/.test(key) && Number.isFinite(Date.parse(value)))
      return new Intl.DateTimeFormat(dateLocale(), {
        dateStyle: 'medium',
        timeStyle: 'medium',
      }).format(new Date(value));
    return ['status', 'priority', 'horizon', 'period', 'kind'].includes(key)
      ? (values[value] ?? value)
      : value;
  };
  const keys = [
    ...new Set([...Object.keys(device ?? {}), ...Object.keys(synced ?? {})]),
  ].filter((key) => key in fields);
  return (
    <div className="conflict-versions">
      {[
        { heading: account.device, record: device },
        { heading: account.synced, record: synced },
      ].map(({ heading, record }) => {
        return (
          <div key={heading}>
            <h4>{heading}</h4>
            {record === null ? (
              <p>{account.deleted}</p>
            ) : (
              <dl>
                {keys.map((key) => (
                  <div
                    key={key}
                    className={
                      !same(device?.[key], synced?.[key])
                        ? 'comparison-changed'
                        : ''
                    }
                  >
                    <dt>
                      {fields[key]}
                      {!same(device?.[key], synced?.[key]) && (
                        <span className="sr-only"> · {t.changed}</span>
                      )}
                    </dt>
                    <dd>{format(record[key], key)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        );
      })}
    </div>
  );
}
