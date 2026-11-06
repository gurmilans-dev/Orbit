import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  Archive,
  CircleCheck,
  Pause,
  Pencil,
  Play,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import type { Goal, Project } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useDatabase } from '../../app/providers/storage-context';
import { deleteGoal, setGoalStatus } from '../../db/repositories/goals';
import {
  deleteProject,
  setProjectStatus,
} from '../../db/repositories/projects';
import { useAction } from '../../lib/use-action';
import { useMessages } from '../../i18n/language-context';
import { directionMessages } from './direction-messages';

export function DirectionActions({
  kind,
  item,
  onEdit,
  onFeedback,
  children,
}: {
  kind: 'goal' | 'project';
  item: Goal | Project;
  onEdit: () => void;
  onFeedback: (message: string) => void;
  children: ReactNode;
}) {
  const db = useDatabase();
  const [deleting, setDeleting] = useState(false);
  const action = useAction();
  const navigate = useNavigate();
  const t = useMessages(directionMessages);
  const statusActions: Array<{ label: string; status: Goal['status'] }> =
    item.status === 'archived'
      ? [{ label: t.restoreActive, status: 'active' }]
      : [
          {
            label:
              item.status === 'completed'
                ? t.reopen
                : kind === 'goal'
                  ? t.markAchieved
                  : t.markCompleted,
            status: item.status === 'completed' ? 'active' : 'completed',
          },
          ...(item.status === 'active'
            ? [{ label: t.pause, status: 'paused' as const }]
            : item.status === 'paused'
              ? [{ label: t.resume, status: 'active' as const }]
              : []),
        ];
  function changeStatus(status: Goal['status']) {
    void action
      .run(() =>
        kind === 'goal'
          ? setGoalStatus(db, item.id, status)
          : setProjectStatus(db, item.id, status),
      )
      .then((saved) => {
        if (saved) onFeedback(t.statusSaved(kind, status));
      });
  }
  return (
    <section
      className="direction-detail-header"
      aria-label={t.management[kind]}
    >
      {children}
      <div className="inline-actions direction-management-actions">
        <Button icon={Pencil} onClick={onEdit} disabled={action.pending}>
          {t.edit[kind]}
        </Button>
        {item.status !== 'archived' && (
          <Button
            icon={Archive}
            disabled={action.pending}
            onClick={() => changeStatus('archived')}
          >
            {t.archive}
          </Button>
        )}
        {item.status === 'archived' && (
          <Button
            icon={Trash2}
            className="button-danger"
            disabled={action.pending}
            onClick={() => setDeleting(true)}
          >
            {t.deletePermanently[kind]}
          </Button>
        )}
      </div>
      <div className="inline-actions direction-lifecycle-actions">
        {statusActions.map(({ label, status }) => (
          <Button
            key={label}
            className={
              status === 'completed'
                ? 'button-success'
                : status === 'paused'
                  ? 'button-warning'
                  : 'button-info'
            }
            icon={
              status === 'completed'
                ? CircleCheck
                : status === 'paused'
                  ? Pause
                  : Play
            }
            disabled={action.pending}
            onClick={() => changeStatus(status)}
          >
            {label}
          </Button>
        ))}
      </div>
      {item.status === 'archived' && (
        <p className="section-help">{t.archivedHelp}</p>
      )}
      {action.error && (
        <p role="alert" className="form-error">
          {action.error}
        </p>
      )}
      {deleting && (
        <ConfirmDialog
          title={t.deleteTitle[kind]}
          description={t.deleteDescription(kind, item.title)}
          confirmLabel={t.deleteConfirm[kind]}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            if (kind === 'goal') await deleteGoal(db, item.id);
            else await deleteProject(db, item.id);
            void navigate(kind === 'goal' ? '/goals' : '/projects', {
              replace: true,
            });
          }}
        />
      )}
    </section>
  );
}
