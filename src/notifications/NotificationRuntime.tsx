import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useDatabase } from '../app/providers/storage-context';
import { useAccount } from '../features/account/account-context';
import { useLanguage, useMessages } from '../i18n/language-context';
import { Button } from '../components/ui/Button';
import { calendarEventSchema } from '../types/domain';
import { reminderDue, reminderExpiryMs } from '../../shared/notifications';
import {
  binding,
  claimReceipt,
  disableBinding,
  notificationDb,
} from './device-db';
import { pushSupported, refreshNotifications, revokePending } from './client';
import { notificationMessages } from './messages';
export function NotificationRuntime() {
  const db = useDatabase();
  const context = useAccount();
  const initializeDevice = context?.initializeNotifications;
  const t = useMessages(notificationMessages);
  const { language } = useLanguage();
  const [notice, setNotice] = useState<{ id: string; title: string }[]>([]);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let stopped = false;
    let checking = false;
    let refreshedAt = 0;
    let initialized = false;
    const check = async () => {
      if (stopped || checking || document.visibilityState !== 'visible') return;
      checking = true;
      try {
        if (!initialized) {
          await initializeDevice?.();
          initialized = true;
        }
        let current = await binding();
        if (stopped || current.accountId !== (context?.account?.id ?? null))
          return;
        if (
          current.enabled &&
          (!pushSupported() || Notification.permission !== 'granted')
        ) {
          await disableBinding();
          current = await binding();
        }
        if (context?.account && navigator.onLine) {
          try {
            if (
              await notificationDb.revocations
                .where('accountId')
                .equals(context.account.id)
                .count()
            ) {
              await context.api.session();
              await revokePending(context.api, context.account.id);
            }
            if (current.enabled && Date.now() - refreshedAt > 60_000) {
              await refreshNotifications(
                context.api,
                context.account.id,
                language,
              );
              refreshedAt = Date.now();
              current = await binding();
            }
          } catch {
            /* Cached offline use and session expiry keep data. */
          }
        }
        if (
          stopped ||
          current.enabled ||
          current.accountId !== (context?.account?.id ?? null)
        )
          return;
        const now = Date.now();
        await notificationDb.receipts
          .where('expiresAt')
          .below(now - 7 * 86_400_000)
          .delete();
        const due: { id: string; title: string }[] = [];
        for (const stored of await db.calendarEvents
          .where('endsAt')
          .above(new Date(now - reminderExpiryMs).toISOString())
          .toArray()) {
          const event = calendarEventSchema.parse(stored);
          for (const reminder of event.reminders ?? []) {
            const when = reminderDue(event.startsAt, reminder.minutesBefore);
            if (
              when <= now &&
              now < when + reminderExpiryMs &&
              (await claimReceipt(
                `local:${db.name}:${event.id}:${reminder.id}:${when}`,
                when + reminderExpiryMs,
              ))
            )
              due.push({ id: event.id, title: event.title });
          }
        }
        if (!stopped && due.length)
          setNotice((previous) => [...previous, ...due].slice(-3));
        if (!stopped) setFailed(false);
      } catch {
        if (!stopped) setFailed(true);
      } finally {
        checking = false;
      }
    };
    const run = () => {
      void check();
    };
    run();
    const timer = setInterval(run, 5000);
    window.addEventListener('online', run);
    window.addEventListener('focus', run);
    document.addEventListener('visibilitychange', run);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener('online', run);
      window.removeEventListener('focus', run);
      document.removeEventListener('visibilitychange', run);
    };
  }, [
    db,
    context?.account?.id,
    context?.api,
    context?.account,
    initializeDevice,
    language,
    revision,
  ]);
  return (
    <>
      {failed && (
        <p role="alert">
          {t.localError}{' '}
          <Button onClick={() => setRevision((value) => value + 1)}>
            {t.retry}
          </Button>
        </p>
      )}
      {notice.length > 0 && (
        <aside className="notification-banner" aria-label={t.local}>
          <p role="status">{t.local}</p>
          {notice.map((item, index) => (
            <p key={`${item.id}-${index}`}>
              <Link to={`/planner?event=${item.id}`}>
                {item.title} · {t.view}
              </Link>
            </p>
          ))}
          <Button onClick={() => setNotice([])}>{t.dismiss}</Button>
        </aside>
      )}
    </>
  );
}
