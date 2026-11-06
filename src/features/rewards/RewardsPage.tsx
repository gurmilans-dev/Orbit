import { matchesSearch } from '../../lib/collection-search';
import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { useStorage } from '../../app/providers/storage-context';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useDatabase } from '../../app/providers/storage-context';
import {
  createReward,
  updateReward,
  setRewardArchived,
  deleteReward,
  redeemReward,
  readRewardData,
  type RewardData,
} from '../../db/repositories/rewards';
import { useLocalDay } from '../../lib/use-local-day';
import { useDatabaseQuery } from '../../lib/use-database-query';
import { useAction } from '../../lib/use-action';
import { actionErrorMessage } from '../../lib/action-errors';
import { formatCalendarDate, startOfWeek } from '../../lib/dates';
import type { Reward } from '../../types/domain';
import { RewardEditor } from './RewardEditor';
import { changedRewardFields } from './reward-form';
import { conditionLabel, rewardEligibility } from './reward-rules';
import { dateLocale } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';
import { rewardMessages } from './reward-messages';
import {
  CollectionSearch,
  SearchEmpty,
} from '../../components/ui/CollectionSearch';

export function RewardsPage() {
  const { state } = useStorage();
  const t = useMessages(rewardMessages);
  return (
    <>
      <PageHeader title={t.title} description={t.description} />
      {state.status === 'ready' ? (
        <RewardsContent />
      ) : (
        <p>{state.status === 'opening' ? t.opening : t.reconnect}</p>
      )}
    </>
  );
}
function RewardsContent() {
  const db = useDatabase();
  const t = useMessages(rewardMessages);
  const today = useLocalDay();
  const result = useDatabaseQuery(
    useCallback(() => readRewardData(db, today), [db, today]),
  );
  const [view, setView] = useState('active');
  const [editor, setEditor] = useState<{
    initial?: Reward;
    sources: RewardData;
  } | null>(null);
  const [feedback, setFeedback] = useState('');
  const [search, setSearch] = useState('');
  const visible =
    result.status === 'ready'
      ? result.data.rewards.filter(
          (reward) =>
            matchesSearch(search, reward.title) &&
            (view === 'archived'
              ? reward.status === 'archived'
              : reward.status === 'active' &&
                (view !== 'available' ||
                  rewardEligibility(
                    reward,
                    result.data,
                    result.data.redemptions,
                    today,
                  ).available)),
        )
      : [];
  return (
    <>
      <div className="collection-toolbar">
        <CollectionSearch value={search} onChange={setSearch} />
        <Button
          variant="primary"
          disabled={result.status !== 'ready'}
          onClick={() => {
            if (result.status === 'ready') setEditor({ sources: result.data });
          }}
        >
          {t.create}
        </Button>
      </div>
      <div className="view-controls" role="group" aria-label={t.view}>
        {(['active', 'available', 'redeemed', 'archived'] as const).map(
          (value) => (
            <Button
              key={value}
              variant="ghost"
              aria-pressed={view === value}
              onClick={() => setView(value)}
            >
              {t.views[value]}
            </Button>
          ),
        )}
      </div>
      <p className="section-help">
        {t.weekNote(
          formatCalendarDate(startOfWeek(today), {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
        )}
      </p>
      {feedback && (
        <p className="form-feedback" role="status">
          {feedback}
        </p>
      )}
      {result.status === 'loading' && <p role="status">{t.loading}</p>}
      {result.status === 'error' && (
        <div role="alert">
          <p>{actionErrorMessage(result.error)}</p>
          <Button onClick={result.retry}>{t.tryLoadingAgain}</Button>
        </div>
      )}
      {result.status === 'ready' && (
        <>
          {view === 'redeemed' ? (
            result.data.redemptions.filter((item) =>
              matchesSearch(search, item.rewardTitle, item.sourceTitle),
            ).length ? (
              <ul className="direction-list">
                {result.data.redemptions
                  .filter((item) =>
                    matchesSearch(search, item.rewardTitle, item.sourceTitle),
                  )
                  .map((item) => (
                    <li key={item.id} className="direction-row">
                      <h2>{item.rewardTitle}</h2>
                      <p className="direction-status">
                        {t.enjoyedAt(
                          new Intl.DateTimeFormat(dateLocale(), {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          }).format(new Date(item.redeemedAt)),
                        )}
                      </p>
                      <p className="field-help">
                        {item.period === 'once'
                          ? t.oneTime
                          : t.weekOf(
                              formatCalendarDate(item.period, {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              }),
                            )}
                      </p>
                      <p className="field-help">
                        {conditionLabel(item.condition, item.sourceTitle)}
                      </p>
                      <p className="field-help">{t.savedAtRedemption}</p>
                    </li>
                  ))}
              </ul>
            ) : search ? (
              <SearchEmpty />
            ) : (
              <p className="compact-empty">{t.noneEnjoyed}</p>
            )
          ) : visible.length ? (
            <ul className="direction-list">
              {visible.map((reward) => (
                <RewardRow
                  key={reward.id}
                  reward={reward}
                  data={result.data}
                  today={today}
                  onEdit={() =>
                    setEditor({ initial: reward, sources: result.data })
                  }
                  onFeedback={setFeedback}
                />
              ))}
            </ul>
          ) : search ? (
            <SearchEmpty />
          ) : (
            <p className="compact-empty">
              {view === 'archived'
                ? t.emptyArchived
                : view === 'available'
                  ? t.emptyAvailable
                  : t.emptyActive}
            </p>
          )}
        </>
      )}
      {editor && (
        <RewardEditor
          initial={editor.initial}
          sources={editor.sources}
          onClose={() => setEditor(null)}
          onSubmit={async (draft) => {
            if (editor.initial)
              await updateReward(
                db,
                editor.initial.id,
                changedRewardFields(editor.initial, draft),
              );
            else await createReward(db, draft);
            setFeedback(editor.initial ? t.saved : t.created);
          }}
        />
      )}
    </>
  );
}
function RewardRow({
  reward,
  data,
  today,
  onEdit,
  onFeedback,
}: {
  reward: Reward;
  data: RewardData;
  today: string;
  onEdit: () => void;
  onFeedback: (message: string) => void;
}) {
  const db = useDatabase();
  const action = useAction();
  const t = useMessages(rewardMessages);
  const [confirm, setConfirm] = useState<{
    kind: 'redeem' | 'delete';
    period: string;
    updatedAt: string;
  } | null>(null);
  const state = rewardEligibility(reward, data, data.redemptions, today);
  const hasHistory = data.redemptions.some(
    (item) => item.rewardId === reward.id,
  );
  const sourcePath =
    reward.condition.kind === 'habit_weekly'
      ? '/habits'
      : `/${reward.condition.kind === 'goal_achieved' ? 'goals' : 'projects'}/${reward.condition.sourceId}`;
  return (
    <li
      className={`direction-row ${state.available ? 'is-available' : ''}`}
      aria-busy={action.pending}
    >
      <h2>{reward.title}</h2>
      {reward.description && (
        <p className="direction-description">{reward.description}</p>
      )}
      <p className="field-help">
        {conditionLabel(
          reward.condition,
          state.source?.title ?? t.unavailableSource,
        )}
      </p>
      <p className="direction-status">{state.message}</p>
      <Link to={sourcePath}>{t.viewSource[reward.condition.kind]}</Link>
      <div className="inline-actions reward-actions">
        {state.available && (
          <Button
            variant="primary"
            onClick={() =>
              setConfirm({
                kind: 'redeem',
                period: state.period,
                updatedAt: reward.updatedAt,
              })
            }
          >
            {t.markEnjoyed}
          </Button>
        )}
        <Button disabled={action.pending} onClick={onEdit}>
          {t.edit}
        </Button>
        <Button
          disabled={action.pending}
          onClick={() => {
            void action
              .run(() =>
                setRewardArchived(db, reward.id, reward.status !== 'archived'),
              )
              .then((saved) => {
                if (saved)
                  onFeedback(
                    reward.status === 'archived' ? t.restored : t.archived,
                  );
              });
          }}
        >
          {reward.status === 'archived' ? t.restore : t.archive}
        </Button>
        {reward.status === 'archived' && !hasHistory && (
          <Button
            className="button-danger"
            disabled={action.pending}
            onClick={() =>
              setConfirm({
                kind: 'delete',
                period: state.period,
                updatedAt: reward.updatedAt,
              })
            }
          >
            {t.removePermanently}
          </Button>
        )}
      </div>
      {reward.status === 'archived' && hasHistory && (
        <p className="field-help">{t.historyKept}</p>
      )}
      {action.error && (
        <p role="alert" className="form-error">
          {action.error}
        </p>
      )}
      {confirm && (
        <ConfirmDialog
          destructive={confirm.kind === 'delete'}
          title={confirm.kind === 'redeem' ? t.redeemTitle : t.removeTitle}
          description={
            confirm.kind === 'redeem'
              ? t.redeemDescription(reward.title, confirm.period === 'once')
              : t.removeDescription(reward.title)
          }
          confirmLabel={
            confirm.kind === 'redeem' ? t.markEnjoyed : t.removeConfirm
          }
          onClose={() => setConfirm(null)}
          onConfirm={async () => {
            if (confirm.kind === 'redeem') {
              await redeemReward(
                db,
                reward.id,
                confirm.period,
                confirm.updatedAt,
              );
              onFeedback(t.recorded);
            } else {
              await deleteReward(db, reward.id);
              onFeedback(t.removed);
            }
          }}
        />
      )}
    </li>
  );
}
