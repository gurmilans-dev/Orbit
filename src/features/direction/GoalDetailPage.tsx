import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useDatabase } from '../../app/providers/storage-context';
import { updateGoal } from '../../db/repositories/goals';
import { createProject, updateProject } from '../../db/repositories/projects';
import type { Goal } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAction } from '../../lib/use-action';
import { formatCalendarDate } from '../../lib/dates';
import { useWorkData } from './use-direction-data';
import { DirectionGate, DirectionQueryState } from './DirectionState';
import { useDetailHeading } from './use-detail-heading';
import { DirectionActions } from './DirectionActions';
import { DirectionEditor } from './DirectionEditor';
import { AssociationDialog } from './AssociationDialog';
import { GoalTimeframe, ProjectRows, WorkStatus } from './DirectionRows';
import { goalChanges } from './direction-form';
import { workStatusLabel } from './direction-rules';
import { orderedTasks } from '../tasks/task-rules';
import { useMessages } from '../../i18n/language-context';
import { directionMessages } from './direction-messages';

export function GoalDetailPage() {
  const { id = '' } = useParams();
  const t = useMessages(directionMessages);
  return (
    <DirectionGate title={t.goal}>
      <GoalDetail id={id} />
    </DirectionGate>
  );
}

function GoalDetail({ id }: { id: string }) {
  const db = useDatabase();
  const t = useMessages(directionMessages);
  const result = useWorkData();
  const action = useAction();
  const [editing, setEditing] = useState<Goal>();
  const [creating, setCreating] = useState<Goal[] | null>(null);
  const [associating, setAssociating] = useState<Array<{
    id: string;
    label: string;
  }> | null>(null);
  const [feedback, setFeedback] = useState('');
  const goal =
    result.status === 'ready'
      ? result.data.goals.find((item) => item.id === id)
      : undefined;
  const title =
    goal?.title ?? (result.status === 'ready' ? t.goalNotFound : t.goal);
  useDetailHeading(title);
  function notify(message: string) {
    setFeedback(message);
    document
      .querySelector<HTMLElement>('main h1')
      ?.focus({ preventScroll: true });
  }
  const projects =
    result.status === 'ready'
      ? result.data.projects.filter((item) => item.goalId === id)
      : [];
  const projectIds = new Set(projects.map((project) => project.id));
  const nextTasks =
    result.status === 'ready'
      ? orderedTasks(
          result.data.tasks.filter(
            (task) =>
              task.projectId &&
              projectIds.has(task.projectId) &&
              task.status === 'open',
          ),
        ).slice(0, 5)
      : [];
  return (
    <>
      <Link className="back-link" to="/goals">
        {t.backToGoals}
      </Link>
      {result.status === 'ready' && goal ? (
        <DirectionActions
          kind="goal"
          item={goal}
          onEdit={() => setEditing(goal)}
          onFeedback={notify}
        >
          <PageHeader
            title={title}
            description={<WorkStatus item={goal} goal />}
            descriptionVisible
          />
        </DirectionActions>
      ) : (
        <PageHeader title={title} description={t.goalFallbackDescription} />
      )}
      <DirectionQueryState result={result} />
      {result.status === 'ready' && !goal && (
        <p>
          {t.goalMissingBefore}
          <Link to="/projects">{t.projects}</Link>
          {t.goalMissingAfter}
        </p>
      )}
      {result.status === 'ready' && goal && (
        <>
          {feedback && (
            <p className="form-feedback" role="status">
              {feedback}
            </p>
          )}
          {goal.description && (
            <p className="direction-description">{goal.description}</p>
          )}
          <GoalTimeframe goal={goal} />
          <p className="section-help">{t.achievementNote}</p>
          <section
            className="task-section direction-section"
            aria-labelledby="supporting-projects-heading"
          >
            <h2 id="supporting-projects-heading">{t.supportingProjects}</h2>
            <div className="inline-actions">
              <Button
                variant="primary"
                onClick={() => setCreating(result.data.goals)}
              >
                {t.create.project}
              </Button>
              <Button
                onClick={() =>
                  setAssociating(
                    result.data.projects
                      .filter((item) => item.goalId !== id)
                      .map((item) => ({
                        id: item.id,
                        label: `${item.title} · ${workStatusLabel(item.status)} · ${item.goalId ? result.data.goals.find((parent) => parent.id === item.goalId)?.title : t.independent}`,
                      })),
                  )
                }
              >
                {t.associateExistingProject}
              </Button>
            </div>
            <p className="section-help">
              {t.projectCounts(
                projects.filter((item) => item.status === 'active').length,
                projects.filter((item) => item.status === 'paused').length,
                projects.filter((item) => item.status === 'completed').length,
                projects.filter((item) => item.status === 'archived').length,
              )}
            </p>
            {projects.length ? (
              <ProjectRows
                projects={projects}
                goals={result.data.goals}
                tasks={result.data.tasks}
                nested
                removing={action.pending}
                onRemove={(projectId) => {
                  void action
                    .run(() =>
                      updateProject(db, projectId, { goalId: undefined }),
                    )
                    .then((saved) => {
                      if (saved) notify(t.projectIndependentAgain);
                    });
                }}
              />
            ) : (
              <p className="compact-empty">{t.noSupporting}</p>
            )}
            {action.error && (
              <p className="form-error" role="alert">
                {action.error}
              </p>
            )}
          </section>
          <section
            className="task-section"
            aria-labelledby="next-activities-heading"
          >
            <h2 id="next-activities-heading">{t.nextActivities}</h2>
            <p className="section-help">{t.nextActivitiesHelp}</p>
            {nextTasks.length ? (
              <ul className="direction-list">
                {nextTasks.map((task) => (
                  <li className="direction-row" key={task.id}>
                    <Link to={`/projects/${task.projectId}`}>{task.title}</Link>
                    <p className="field-help">
                      {
                        projects.find(
                          (project) => project.id === task.projectId,
                        )?.title
                      }{' '}
                      ·{' '}
                      {task.scheduledDate
                        ? formatCalendarDate(task.scheduledDate, {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : t.unscheduled}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="compact-empty">{t.noOpenTasks}</p>
            )}
          </section>
        </>
      )}
      {editing && (
        <DirectionEditor
          kind="goal"
          editing
          initial={editing}
          onClose={() => setEditing(undefined)}
          onSubmit={async (draft) => {
            await updateGoal(db, id, goalChanges(editing, draft));
            setFeedback(t.goalUpdated);
          }}
        />
      )}
      {creating && (
        <DirectionEditor
          kind="project"
          initial={{ title: '', goalId: id }}
          goals={creating}
          onClose={() => setCreating(null)}
          onSubmit={async (draft) => {
            await createProject(db, draft);
            setFeedback(t.supportingCreated);
          }}
        />
      )}
      {associating && (
        <AssociationDialog
          kind="project"
          options={associating}
          onClose={() => setAssociating(null)}
          onSubmit={async (projectId) => {
            await updateProject(db, projectId, { goalId: id });
            setFeedback(t.projectAssociated);
          }}
        />
      )}
    </>
  );
}
