import { useCallback, useEffect, useState } from 'react';
import { useLanguage, useMessages } from '../../i18n/language-context';
import { useAccount } from '../account/account-context';
import { Button } from '../../components/ui/Button';
import { useDatabaseQuery } from '../../lib/use-database-query';
import { notificationDb } from '../../notifications/device-db';
import {
  disableNotifications,
  enableNotifications,
  notificationConfig,
  pushSupported,
  testNotifications,
} from '../../notifications/client';
import { notificationErrorText } from '../../notifications/error-feedback';
import { notificationMessages } from '../../notifications/messages';
import { Bell, BellOff, Send, ShieldCheck, ShieldX } from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
export function NotificationControls() {
  const context = useAccount();
  const { language } = useLanguage();
  const t = useMessages(notificationMessages);
  const current = useDatabaseQuery(
    useCallback(() => notificationDb.meta.get('binding'), []),
  );
  const [online, setOnline] = useState(() => navigator.onLine);
  const api = context?.api;
  const verified = context?.account?.verified;
  useEffect(() => {
    const changed = () => setOnline(navigator.onLine);
    window.addEventListener('online', changed);
    window.addEventListener('offline', changed);
    return () => {
      window.removeEventListener('online', changed);
      window.removeEventListener('offline', changed);
    };
  }, []);
  const config = useDatabaseQuery(
    useCallback(
      async () =>
        verified && online && api
          ? notificationConfig(api)
          : { enabled: false, publicKey: '' },
      [verified, online, api],
    ),
  );
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<'sent' | 'disabled' | ''>('');
  const [error, setError] = useState('');
  const [testing, setTesting] = useState(false);
  const [permission, setPermission] = useState(() =>
    typeof Notification === 'undefined' ? 'default' : Notification.permission,
  );
  useEffect(() => {
    const refresh = () =>
      setPermission(
        typeof Notification === 'undefined'
          ? 'default'
          : Notification.permission,
      );
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  async function act(
    action: () => Promise<void>,
    success: 'sent' | 'disabled' | '',
  ) {
    if (busy) return;
    setBusy(true);
    setFeedback('');
    setError('');
    try {
      await action();
      setPermission(
        typeof Notification === 'undefined'
          ? 'default'
          : Notification.permission,
      );
      setFeedback(success);
    } catch (error) {
      setError(notificationErrorText(error, t.error));
    } finally {
      setBusy(false);
    }
  }
  const deviceBinding =
    current.status === 'ready' &&
    current.data?.accountId === context?.account?.id
      ? current.data
      : undefined;
  const enabled = deviceBinding?.enabled ?? false;
  return (
    <section
      className="settings-section"
      aria-labelledby="notifications-heading"
    >
      <div className="section-intro">
        <h2 id="notifications-heading">{t.title}</h2>
        <p>{t.intro}</p>
      </div>
      <div>
        <p role="status">
          {!context?.account?.verified
            ? t.guest
            : !pushSupported()
              ? t.unsupported
              : permission === 'denied'
                ? t.denied
                : enabled
                  ? t.on
                  : config.status === 'ready' && !config.data.enabled
                    ? t.unconfigured
                    : !deviceBinding && current.status !== 'error'
                      ? t.preparing
                      : t.off}
        </p>
        <p className="field-help">{t.privacy}</p>
        <p className="field-help">
          {t.permission}:{' '}
          <StatusBadge
            icon={
              permission === 'denied'
                ? ShieldX
                : permission === 'granted'
                  ? ShieldCheck
                  : Bell
            }
            tone={
              permission === 'denied'
                ? 'warning'
                : permission === 'granted'
                  ? 'success'
                  : 'neutral'
            }
          >
            {permission === 'denied' ? t.deniedPermission : t[permission]}
          </StatusBadge>
        </p>
        <p className="field-help">{t.online}</p>
        {current.status === 'error' && (
          <p role="alert">
            {t.failed}
            <Button onClick={current.retry}>{t.retry}</Button>
          </p>
        )}
        {config.status === 'error' && (
          <p role="alert">
            {t.failed}
            <Button onClick={config.retry}>{t.retry}</Button>
          </p>
        )}
        <div className="inline-actions">
          <Button
            icon={Bell}
            disabled={
              busy ||
              enabled ||
              !deviceBinding ||
              !context?.account?.verified ||
              !pushSupported() ||
              permission === 'denied' ||
              !navigator.onLine ||
              config.status !== 'ready' ||
              !config.data.enabled
            }
            onClick={() => {
              if (context?.account && config.status === 'ready')
                void act(
                  () =>
                    enableNotifications(
                      context.api,
                      context.account!.id,
                      language,
                      config.data.publicKey,
                    ),
                  '',
                );
            }}
          >
            {t.enable}
          </Button>
          <Button
            icon={BellOff}
            disabled={busy || !enabled}
            onClick={() => {
              void act(
                () => disableNotifications(context?.api, context?.account?.id),
                'disabled',
              );
            }}
          >
            {t.disable}
          </Button>
          <Button
            icon={Send}
            disabled={
              busy || !enabled || permission !== 'granted' || !navigator.onLine
            }
            onClick={() => {
              if (!context?.account) return;
              const { api, account } = context;
              setTesting(true);
              void act(
                () => testNotifications(api, account.id, language),
                'sent',
              ).finally(() => setTesting(false));
            }}
          >
            {testing ? t.testing : t.test}
          </Button>
        </div>
        {busy && (
          <p role="status" className="field-help">
            {testing ? t.testing : t.saving}
          </p>
        )}
        {feedback && (
          <p role="status" className="form-feedback">
            {t[feedback]}
          </p>
        )}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
