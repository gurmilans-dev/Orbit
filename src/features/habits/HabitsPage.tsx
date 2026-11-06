import { matchesSearch } from '../../lib/collection-search';
import { useState } from 'react';
import { useStorage } from '../../app/providers/storage-context';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { useDatabase } from '../../app/providers/storage-context';
import { createHabit, updateHabit } from '../../db/repositories/habits';
import type { Habit, HabitDraft, HabitPatch } from '../../types/domain';
import { actionErrorMessage } from '../../lib/action-errors';
import { useLocalDay } from '../../lib/use-local-day';
import { HabitEditor } from './HabitEditor';
import { HabitRow } from './HabitRow';
import { HabitHistory } from './HabitHistory';
import { useHabitData } from './use-habit-data';
import { useMessages } from '../../i18n/language-context';
import { habitMessages } from './habit-messages';
import {
  CollectionSearch,
  SearchEmpty,
} from '../../components/ui/CollectionSearch';

function changedHabitFields(before: Habit, after: HabitDraft): HabitPatch {
  return {
    ...(before.title !== after.title ? { title: after.title } : {}),
    ...(before.description !== after.description
      ? { description: after.description }
      : {}),
    ...(JSON.stringify(before.schedule) !== JSON.stringify(after.schedule)
      ? { schedule: after.schedule }
      : {}),
  };
}

export function HabitsPage() {
  const { state } = useStorage();
  const t = useMessages(habitMessages);
  return (
    <>
      <PageHeader title={t.title} description={t.description} />
      {state.status === 'ready' ? (
        <HabitsContent />
      ) : (
        <p>{state.status === 'opening' ? t.opening : t.reconnect}</p>
      )}
    </>
  );
}

function HabitsContent() {
  const db = useDatabase();
  const t = useMessages(habitMessages);
  const today = useLocalDay();
  const result = useHabitData();
  const [view, setView] = useState<'active' | 'archived'>('active');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [historyId, setHistoryId] = useState<string>();
  const [feedback, setFeedback] = useState('');
  const [search, setSearch] = useState('');
  const habits = result.status === 'ready' ? result.data.habits : [];
  const completions = result.status === 'ready' ? result.data.completions : [];
  const history = habits.find((habit) => habit.id === historyId);
  function notify(message: string) {
    setFeedback(message);
    document.getElementById(`habits-view-${view}`)?.focus();
  }
  return (
    <>
      <div className="collection-toolbar">
        <CollectionSearch value={search} onChange={setSearch} />
        <Button variant="primary" onClick={() => setCreating(true)}>
          {t.create}
        </Button>
      </div>
      <div className="view-controls" role="group" aria-label={t.view}>
        {(['active', 'archived'] as const).map((status) => (
          <Button
            key={status}
            id={`habits-view-${status}`}
            variant="ghost"
            aria-pressed={view === status}
            onClick={() => setView(status)}
          >
            {t.views[status]}
          </Button>
        ))}
      </div>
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
      {result.status === 'ready' &&
        (habits.some(
          (habit) =>
            habit.status === view &&
            matchesSearch(search, habit.title, habit.description),
        ) ? (
          <>
            <p className="section-help habit-list-intro">
              {view === 'active' ? t.activeIntro : t.archivedIntro}
            </p>
            <ul className="habit-list">
              {habits
                .filter(
                  (habit) =>
                    habit.status === view &&
                    matchesSearch(search, habit.title, habit.description),
                )
                .map((habit) => (
                  <HabitRow
                    key={habit.id}
                    habit={habit}
                    date={today}
                    today={today}
                    completions={completions}
                    manage
                    onEdit={() => setEditing(habit)}
                    onHistory={() => setHistoryId(habit.id)}
                    onFeedback={notify}
                  />
                ))}
            </ul>
          </>
        ) : search ? (
          <SearchEmpty />
        ) : (
          <p className="compact-empty">
            {view === 'active' ? t.emptyActive : t.emptyArchived}
          </p>
        ))}
      {creating && (
        <HabitEditor
          onClose={() => setCreating(false)}
          onSubmit={async (draft) => {
            await createHabit(db, draft);
            setFeedback(t.created);
          }}
        />
      )}
      {editing && (
        <HabitEditor
          initial={editing}
          onClose={() => setEditing(null)}
          onSubmit={async (draft) => {
            await updateHabit(
              db,
              editing.id,
              changedHabitFields(editing, draft),
            );
            setFeedback(t.updated);
          }}
        />
      )}
      {history && (
        <HabitHistory
          habit={history}
          completions={completions}
          today={today}
          onClose={() => setHistoryId(undefined)}
        />
      )}
    </>
  );
}
