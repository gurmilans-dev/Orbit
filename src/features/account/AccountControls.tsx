import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type SubmitEvent,
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  collections,
  recordKey,
  naturalKey,
  type Snapshot,
  type SyncConflict,
} from '../../../shared/contracts';
import { db as guestDatabase } from '../../db/db';
import { exportBackup } from '../../db/backup';
import { parseBackupText } from '../../lib/backup-format';
import { useDatabaseQuery } from '../../lib/use-database-query';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useMessages } from '../../i18n/language-context';
import { settingsMessages } from '../settings/settings-messages';
import { ApiError } from '../../sync/api';
import { useAccount } from './account-context';
import { accountMessages } from './account-messages';
import { useSyncStatus } from './use-sync-status';
import { ComparisonValues } from './ComparisonValues';
import { SyncIndicator } from './SyncIndicator';
import {
  RefreshCw,
  LogIn,
  LogOut,
  ShieldCheck,
  Copy,
  LoaderCircle,
  MailCheck,
} from 'lucide-react';

type FormMode = 'login' | 'register' | 'forgot' | 'verify' | 'reset';
export function AccountControls() {
  const context = useAccount();
  const t = useMessages(accountMessages);
  const state = useSyncStatus(context?.engine);
  const [form, setForm] = useState<FormMode | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [review, setReview] = useState<{
    data: Snapshot;
    id: string;
    matching: number;
  } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  if (!context) return null;
  const { account, engine } = context;
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await action();
    } catch (e) {
      setError(errorText(e, t.error));
    } finally {
      setBusy(false);
    }
  }
  async function reviewGuest() {
    if (!engine) return;
    const backup = parseBackupText(await exportBackup(guestDatabase));
    const hash = [
      ...new Uint8Array(
        await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(JSON.stringify(backup.data)),
        ),
      ),
    ]
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    const marker = `copy/${engine.account.id}/${hash}`;
    const previous = await guestDatabase.syncMeta.get(marker);
    const id = previous?.value ?? crypto.randomUUID();
    if (!previous) await guestDatabase.syncMeta.put({ key: marker, value: id });
    let matching = 0;
    for (const c of collections)
      for (const r of backup.data[c])
        if (await engine.database.table(c).get(recordKey(c, r))) matching++;
    setReview({ data: backup.data, id, matching });
  }
  return (
    <section
      className="settings-section account-section"
      aria-labelledby="account-heading"
    >
      <div className="section-intro">
        <h2 id="account-heading">{t.heading}</h2>
        <p>{t.intro}</p>
      </div>
      {account ? (
        <>
          <div className="account-identity">
            <strong>{account.email}</strong>
            <p role="status">
              <SyncIndicator state={state} />
            </p>
            {state === 'limited' && <p className="field-help">{t.limitHelp}</p>}
          </div>
          <div className="inline-actions">
            <Button
              icon={RefreshCw}
              disabled={busy || state === 'syncing'}
              onClick={() => {
                void run(() => engine?.sync() ?? Promise.resolve());
              }}
            >
              {t.syncNow}
            </Button>
            {!account.verified && (
              <Button
                icon={sendingEmail ? LoaderCircle : ShieldCheck}
                className={sendingEmail ? 'account-pending' : ''}
                disabled={busy}
                onClick={() => {
                  void run(async () => {
                    setSendingEmail(true);
                    try {
                      await context.api.session();
                      await context.api.request('auth/resend', {});
                      setFeedback(t.sent);
                    } finally {
                      setSendingEmail(false);
                    }
                  });
                }}
              >
                {sendingEmail ? t.pending.resend : t.resend}
              </Button>
            )}
            <Button icon={LogIn} onClick={() => setForm('login')}>
              {t.login}
            </Button>
            <Button icon={LogOut} onClick={() => setLeaving(true)}>
              {t.signOut}
            </Button>
          </div>
          <div className="account-migration">
            <h3>{t.migration}</h3>
            <p>{t.migrationHelp}</p>
            <Button
              icon={Copy}
              disabled={busy}
              onClick={() => {
                void run(reviewGuest);
              }}
            >
              {t.reviewCopy}
            </Button>
          </div>
          {engine && <Conflicts />}
        </>
      ) : (
        <>
          <strong>{t.guest}</strong>
          <p>{t.guestHelp}</p>
          <div className="inline-actions">
            <Button variant="primary" onClick={() => setForm('login')}>
              {t.login}
            </Button>
            <Button onClick={() => setForm('register')}>{t.register}</Button>
          </div>
        </>
      )}
      {feedback && (
        <p role="status" className="form-feedback">
          {feedback}
        </p>
      )}
      {sendingEmail && (
        <p role="status" className="account-progress">
          {t.pending.resend}
        </p>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {form && (
        <AccountForm
          mode={form}
          onMode={setForm}
          onClose={() => setForm(null)}
          onFeedback={setFeedback}
        />
      )}
      <EmailAction onFeedback={setFeedback} />
      {leaving && (
        <ConfirmDialog
          title={t.signOutTitle}
          description={t.signOutHelp}
          confirmLabel={t.signOut}
          onClose={() => setLeaving(false)}
          onConfirm={context.signOut}
          destructive={false}
        />
      )}
      {review && engine && (
        <ConfirmDialog
          title={t.copyTitle}
          description={t.copySummary(
            Object.values(review.data).reduce(
              (sum, list) => sum + list.length,
              0,
            ),
            review.matching,
          )}
          confirmLabel={t.copy}
          destructive={false}
          onClose={() => setReview(null)}
          onConfirm={async () => {
            await engine.importGuest(review.data, review.id);
            setFeedback(t.copied);
          }}
        >
          <CollectionCounts data={review.data} />
        </ConfirmDialog>
      )}
    </section>
  );
}
function CollectionCounts({ data }: { data: Snapshot }) {
  const labels = useMessages(settingsMessages).backup.collections;
  return (
    <dl className="data-details">
      {collections.map((c) => (
        <div key={c}>
          <dt>{labels[c]}</dt>
          <dd>{data[c].length}</dd>
        </div>
      ))}
    </dl>
  );
}
function EmailAction({
  onFeedback,
}: {
  onFeedback: (message: string) => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const query = new URLSearchParams(location.search);
  const mode = query.has('verify')
    ? 'verify'
    : query.has('reset')
      ? 'reset'
      : null;
  if (!mode) return null;
  return (
    <AccountForm
      key={`${mode}/${query.get(mode)}`}
      token={query.get(mode) ?? ''}
      mode={mode}
      onMode={() => {}}
      onFeedback={onFeedback}
      onClose={() => {
        void navigate('/settings', { replace: true });
      }}
    />
  );
}
function AccountForm({
  mode,
  onMode,
  onClose,
  onFeedback,
  token = '',
}: {
  mode: FormMode;
  onMode: (mode: FormMode) => void;
  onClose: () => void;
  onFeedback: (message: string) => void;
  token?: string;
}) {
  const context = useAccount()!;
  const t = useMessages(accountMessages);
  const id = useId();
  const [email, setEmail] = useState(context.account?.email ?? '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (completed)
      resultRef.current
        ?.closest('dialog')
        ?.querySelector<HTMLElement>('.dialog-header h2')
        ?.focus({ preventScroll: true });
  }, [completed]);
  const title = mode === 'forgot' ? t.recover : t[mode];
  function changeMode(next: FormMode) {
    setError('');
    setCompleted(false);
    setPassword('');
    onMode(next);
  }
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !event.currentTarget.reportValidity()) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') await context.signIn(email, password);
      else {
        await context.api.session();
        await context.api.request(
          `auth/${mode}`,
          mode === 'register'
            ? { email, password }
            : mode === 'forgot'
              ? { email }
              : mode === 'verify'
                ? { token }
                : { token, password },
        );
        if (mode === 'verify') await context.refresh();
        onFeedback(
          mode === 'verify'
            ? t.verified
            : mode === 'reset'
              ? t.resetDone
              : mode === 'register'
                ? t.registrationSent
                : t.recoverySent,
        );
      }
      if (mode === 'register' || mode === 'forgot') {
        setCompleted(true);
      } else onClose();
    } catch (e) {
      setError(errorText(e, t.error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={completed ? t.checkEmail : title}
      onClose={onClose}
      busy={busy}
    >
      {completed ? (
        <div className="account-email-result" ref={resultRef}>
          <MailCheck size={28} aria-hidden="true" />
          <p>
            <strong>{email}</strong>
          </p>
          <p role="status">
            {mode === 'register' ? t.registrationHelp : t.recoverySent}
          </p>
          <p className="field-help">{t.inboxHelp}</p>
          <div className="dialog-actions">
            <Button variant="primary" onClick={() => changeMode('login')}>
              {t.login}
            </Button>
            {mode === 'register' && (
              <Button onClick={() => changeMode('forgot')}>{t.forgot}</Button>
            )}
            <Button onClick={onClose}>{t.close}</Button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            void submit(e);
          }}
          aria-busy={busy}
          className="account-form"
        >
          {mode !== 'reset' && mode !== 'verify' && (
            <div className="form-field">
              <label htmlFor={`${id}-email`}>{t.email}</label>
              <input
                id={`${id}-email`}
                data-autofocus
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                maxLength={254}
                disabled={busy}
              />
            </div>
          )}
          {['login', 'register', 'reset'].includes(mode) && (
            <div className="form-field">
              <label htmlFor={`${id}-password`}>{t.password}</label>
              <input
                id={`${id}-password`}
                type="password"
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={12}
                maxLength={128}
                disabled={busy}
                aria-describedby={`${id}-help`}
              />
              <p id={`${id}-help`} className="field-help">
                {t.passwordHelp}
              </p>
            </div>
          )}
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          {busy && (
            <p role="status" className="account-progress">
              {t.pending[mode]}
            </p>
          )}
          <div className="dialog-actions">
            <Button
              variant="primary"
              type="submit"
              disabled={busy}
              {...(busy ? { icon: LoaderCircle } : {})}
              className={busy ? 'account-pending' : ''}
            >
              {busy ? t.pending[mode] : title}
            </Button>
            {mode === 'login' && (
              <Button disabled={busy} onClick={() => changeMode('forgot')}>
                {t.forgot}
              </Button>
            )}
          </div>
        </form>
      )}
    </Dialog>
  );
}
function Conflicts() {
  const { engine } = useAccount()!;
  const database = engine!.database;
  const t = useMessages(accountMessages);
  const labels = useMessages(settingsMessages).backup.collections;
  const result = useDatabaseQuery(
    useCallback(() => database.syncConflicts.toArray(), [database]),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const current =
    result.status === 'ready'
      ? result.data.find((c) => c.id === selected)
      : undefined;
  if (result.status !== 'ready' || !result.data.length) return null;
  return (
    <div className="account-conflicts">
      <h3>{t.conflicts}</h3>
      <ul>
        {result.data.map((c) => (
          <li key={c.id}>
            <span>
              {[
                ...new Set(c.group.mutations.map((m) => labels[m.collection])),
              ].join(', ')}
            </span>
            <Button onClick={() => setSelected(c.id)}>{t.compare}</Button>
          </li>
        ))}
      </ul>
      {current && (
        <ConflictComparison
          conflict={current}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
function ConflictComparison({
  conflict,
  onClose,
}: {
  conflict: SyncConflict;
  onClose: () => void;
}) {
  const { engine } = useAccount()!;
  const t = useMessages(accountMessages);
  const labels = useMessages(settingsMessages).backup.collections;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function resolve(choice: 'device' | 'synced') {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await engine!.resolve(conflict, choice);
      onClose();
    } catch {
      setError(t.relationship);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog title={t.conflictTitle} busy={busy} onClose={onClose}>
      <p className="dialog-description">{t.conflictHelp}</p>
      {conflict.reason === 'relationships_changed' && <p>{t.relationship}</p>}
      <div
        className="conflict-comparison"
        role="region"
        aria-label={t.conflictTitle}
        tabIndex={0}
      >
        {conflict.group.mutations.map((m) => {
          const synced =
            conflict.current.find(
              (r) => r.collection === m.collection && r.key === m.key,
            )?.value ??
            conflict.current.find(
              (r) =>
                r.collection === m.collection &&
                naturalKey(r) !== null &&
                naturalKey(r) ===
                  naturalKey({ collection: m.collection, value: m.after }),
            )?.value ??
            null;
          const title =
            m.after?.title ??
            m.before?.title ??
            m.after?.content ??
            m.before?.content ??
            m.after?.rewardTitle ??
            m.before?.rewardTitle ??
            m.after?.date ??
            m.before?.date ??
            m.after?.weekStartDate ??
            m.before?.weekStartDate ??
            t.conflictTitle;
          return (
            <section key={`${m.collection}/${m.key}`}>
              <h3>
                {labels[m.collection]} ·{' '}
                {typeof title === 'string' ? title : m.key}
              </h3>
              <ComparisonValues device={m.after} synced={synced} />
            </section>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <Button
          disabled={busy}
          onClick={() => {
            void resolve('synced');
          }}
        >
          {t.keepSynced}
        </Button>
        <Button
          variant="primary"
          disabled={busy}
          onClick={() => {
            void resolve('device');
          }}
        >
          {t.keepDevice}
        </Button>
      </div>
    </Dialog>
  );
}
function errorText(error: unknown, messages: Record<string, string>) {
  return (
    messages[error instanceof ApiError ? error.code : 'unknown'] ??
    messages.unknown ??
    ''
  );
}
