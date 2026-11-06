import { useStorage } from '../../app/providers/storage-context';
import { useLocalDay } from '../../lib/use-local-day';
import { TaskEditorScope } from '../tasks/TaskEditorScope';
import { useMessages } from '../../i18n/language-context';
import { todayMessages } from './today-messages';
import { TaskWorkspace } from './TaskWorkspace';

export function TodayPage() {
  const today = useLocalDay();
  const { state } = useStorage();
  const t = useMessages(todayMessages);
  return (
    <>
      <h1 id="tasks-heading" className="today-title" tabIndex={-1}>
        {t.tasks}
      </h1>
      {state.status === 'ready' ? (
        <TaskEditorScope>
          <TaskWorkspace today={today} />
        </TaskEditorScope>
      ) : (
        <p>{state.status === 'opening' ? t.opening : t.reconnect}</p>
      )}
    </>
  );
}
