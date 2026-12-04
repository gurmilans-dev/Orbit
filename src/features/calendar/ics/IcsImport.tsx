import { useCallback, useEffect, useRef, useState } from 'react';
import { useDatabase } from '../../../app/providers/storage-context';
import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import {
  calendarImportFingerprint,
  importCalendarEvents,
} from '../../../db/repositories/calendar-import';
import { readSearchableCalendarEvents } from '../../../db/repositories/calendar-events';
import { useDatabaseQuery } from '../../../lib/use-database-query';
import {
  formatEventDate,
  formatEventTime,
  localEventFields,
} from '../../../lib/event-time';
import { isCalendarDate } from '../../../lib/dates';
import { useMessages } from '../../../i18n/language-context';
import { icsMessages } from './ics-messages';
import {
  IcsImportError,
  maxIcsBytes,
  parseIcs,
  type IcsItem,
} from './ics-parser';

export function IcsImport({
  zone,
  onClose,
  onImported,
}: {
  zone: string;
  onClose: () => void;
  onImported: (message: string, date?: string) => void;
}) {
  const t = useMessages(icsMessages);
  const [openingZone] = useState(zone);
  const [items, setItems] = useState<IcsItem[]>();
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');
  const [previewKey, setPreviewKey] = useState(0);
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  async function choose(file: File) {
    const revision = ++request.current;
    setPreviewKey(revision);
    setItems(undefined);
    setFileName(file.name);
    setError('');
    setReading(true);
    try {
      if (file.size > maxIcsBytes) throw new IcsImportError('tooLarge');
      if (!/\.ics$/i.test(file.name)) throw new IcsImportError('invalid');
      const text = new TextDecoder('utf-8', { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      const parsed = await parseIcs(text, openingZone, t.location);
      if (request.current === revision) setItems(parsed);
    } catch (cause) {
      if (request.current === revision)
        setError(
          cause instanceof IcsImportError ? t.issues[cause.code] : t.fileError,
        );
    } finally {
      if (request.current === revision) setReading(false);
    }
  }
  return (
    <Dialog title={t.title} onClose={onClose} busy={busy}>
      <div className="ics-import">
        <p className="field-help">{t.help}</p>
        <label className="form-field">
          {t.file}
          <input
            type="file"
            accept=".ics,text/calendar"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void choose(file);
            }}
          />
          <span className="field-help">{t.limits}</span>
        </label>
        <details>
          <summary>{t.privacySummary}</summary>
          <p className="field-help">{t.privacy}</p>
        </details>
        {fileName && <p className="field-help">{fileName}</p>}
        {reading && <p role="status">{t.reading}</p>}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {items ? (
          <IcsPreview
            key={previewKey}
            items={items}
            zone={openingZone}
            onPending={setBusy}
            onClose={onClose}
            onImported={onImported}
          />
        ) : (
          <div className="dialog-actions">
            <Button onClick={onClose}>{t.cancel}</Button>
          </div>
        )}
      </div>
    </Dialog>
  );
}

function IcsPreview({
  items,
  zone,
  onPending,
  onClose,
  onImported,
}: {
  items: IcsItem[];
  zone: string;
  onPending: (pending: boolean) => void;
  onClose: () => void;
  onImported: (message: string, date?: string) => void;
}) {
  const db = useDatabase();
  const t = useMessages(icsMessages);
  const query = useCallback(() => readSearchableCalendarEvents(db), [db]);
  const existing = useDatabaseQuery(query);
  const [excluded, setExcluded] = useState(new Set<number>());
  const [limit, setLimit] = useState(50);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const ids = new Set(
    existing.status === 'ready' ? existing.data.map((event) => event.id) : [],
  );
  const fingerprints = new Set(
    existing.status === 'ready'
      ? existing.data.map(calendarImportFingerprint)
      : [],
  );
  const duplicates = new Set<number>();
  for (const item of items) {
    if (item.status !== 'ready') continue;
    const fingerprint = calendarImportFingerprint(item.draft);
    if (ids.has(item.id) || fingerprints.has(fingerprint))
      duplicates.add(item.key);
    ids.add(item.id);
    fingerprints.add(fingerprint);
  }
  const available = items.filter(
    (item) => item.status === 'ready' && !duplicates.has(item.key),
  );
  const selected = available.filter((item) => !excluded.has(item.key));
  async function save() {
    if (pending || existing.status !== 'ready' || !selected.length) return;
    setPending(true);
    onPending(true);
    setError('');
    try {
      const entries = selected.flatMap((item) =>
        item.status === 'ready' ? [{ id: item.id, draft: item.draft }] : [],
      );
      const result = await importCalendarEvents(db, entries);
      if (!mounted.current) return;
      const first = entries[0];
      const date =
        result.imported && first
          ? localEventFields(first.draft.startsAt, zone).date
          : '';
      onImported(
        t.done(result.imported, result.skipped),
        isCalendarDate(date) ? date : undefined,
      );
      onClose();
    } catch {
      if (mounted.current) setError(t.saveError);
    } finally {
      if (mounted.current) {
        setPending(false);
        onPending(false);
      }
    }
  }
  return (
    <form
      aria-label={t.preview}
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <h3>{t.preview}</h3>
      <p className="field-help">{t.zone(zone)}</p>
      {existing.status === 'loading' && <p role="status">{t.loading}</p>}
      {existing.status === 'error' && (
        <div role="alert">
          <p className="form-error">{t.readError}</p>
          <Button onClick={existing.retry}>{t.retry}</Button>
        </div>
      )}
      {existing.status === 'ready' && (
        <p role="status">
          {t.summary(
            available.length,
            duplicates.size,
            items.filter((item) => item.status === 'unsupported').length,
          )}
        </p>
      )}
      <fieldset disabled={pending || existing.status !== 'ready'}>
        <legend className="sr-only">{t.preview}</legend>
        <div className="ics-selection-actions">
          <Button onClick={() => setExcluded(new Set())}>{t.selectAll}</Button>
          <Button
            onClick={() => setExcluded(new Set(items.map((item) => item.key)))}
          >
            {t.clear}
          </Button>
        </div>
        <ul className="ics-preview-list">
          {items.slice(0, limit).map((item) => (
            <li key={item.key} className="ics-preview-item">
              <label className="ics-select-row">
                <input
                  type="checkbox"
                  disabled={item.status !== 'ready' || duplicates.has(item.key)}
                  checked={
                    item.status === 'ready' &&
                    !duplicates.has(item.key) &&
                    !excluded.has(item.key)
                  }
                  onChange={(event) =>
                    setExcluded((previous) => {
                      const next = new Set(previous);
                      if (event.target.checked) next.delete(item.key);
                      else next.add(item.key);
                      return next;
                    })
                  }
                />
                <span>{item.title || t.untitled}</span>
              </label>
              {item.status === 'unsupported' ? (
                <p className="field-help">{t.issues[item.reason]}</p>
              ) : (
                <>
                  <p>
                    {formatEventDate(item.draft.startsAt, zone)} ·{' '}
                    {formatEventTime(item.draft.startsAt, zone)} —{' '}
                    {formatEventDate(item.draft.endsAt, zone)} ·{' '}
                    {formatEventTime(item.draft.endsAt, zone)}
                  </p>
                  {item.draft.location && (
                    <p className="ics-notes">
                      <strong>{t.location}</strong> ·{' '}
                      <bdi>{item.draft.location}</bdi>
                    </p>
                  )}
                  {duplicates.has(item.key) && (
                    <p className="field-help">{t.existing}</p>
                  )}
                  <details>
                    <summary>{t.details}</summary>
                    {item.draft.description && (
                      <p className="ics-notes">{item.draft.description}</p>
                    )}
                    {item.draft.meetingUrl && <p>{item.draft.meetingUrl}</p>}
                    {item.draft.links?.map((link) => (
                      <p key={link.id}>{link.url}</p>
                    ))}
                    {item.draft.contacts?.map((contact) => (
                      <p key={contact.id}>
                        {contact.name ? `${contact.name} · ` : ''}
                        {contact.email}
                      </p>
                    ))}
                  </details>
                </>
              )}
              {item.warnings.map((warning) => (
                <p key={warning} className="field-help">
                  {t.warnings[warning]}
                </p>
              ))}
            </li>
          ))}
        </ul>
        {items.length > limit && (
          <Button onClick={() => setLimit((count) => count + 50)}>
            {t.more}
          </Button>
        )}
      </fieldset>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <Button disabled={pending} onClick={onClose}>
          {t.cancel}
        </Button>
        <Button
          variant="primary"
          type="submit"
          disabled={pending || existing.status !== 'ready' || !selected.length}
        >
          {pending ? t.importing : t.import(selected.length)}
        </Button>
      </div>
    </form>
  );
}
