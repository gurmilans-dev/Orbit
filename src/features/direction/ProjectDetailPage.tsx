import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useDatabase } from '../../app/providers/storage-context';
import { updateProject } from '../../db/repositories/projects';
import { createTask, updateTask } from '../../db/repositories/tasks';
import type { Goal, Project } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { useLocalDay } from '../../lib/use-local-day';
import { TaskEditor } from '../tasks/TaskEditor';
import { TaskRow } from '../tasks/TaskRow';
import { TaskEditorScope } from '../tasks/TaskEditorScope';
import { orderedTasks } from '../tasks/task-rules';
import { DirectionGate, DirectionQueryState } from './DirectionState';
import { useDetailHeading } from './use-detail-heading';
import { DirectionActions } from './DirectionActions';
import { WorkStatus } from './DirectionRows';
import { DirectionEditor } from './DirectionEditor';
import { AssociationDialog } from './AssociationDialog';
import { useWorkData } from './use-direction-data';
import { projectChanges } from './direction-form';
import {
  projectCompletionRatio,
  projectProgress,
  workStatusLabel,
} from './direction-rules';
import { ProgressTrack } from '../../components/ui/ProgressTrack';
import { taskMessages } from '../tasks/task-messages';
import { useMessages } from '../../i18n/language-context';
import { directionMessages } from './direction-messages';

export function ProjectDetailPage() {
  const { id = '' } = useParams();
  const t = useMessages(directionMessages);
  return (
    <DirectionGate title={t.project}>
      <TaskEditorScope key={id}>
        <ProjectDetail id={id} />
      </TaskEditorScope>
    </DirectionGate>
  );
}

function ProjectDetail({ id }: { id: string }) {
  const db = useDatabase();
  const t = useMessages(directionMessages);
  const taskText = useMessages(taskMessages);
  const today = useLocalDay();
  const result = useWorkData();
  const [editing, setEditing] = useState<{ project: Project; goals: Goal[] }>();
  const [creating, setCreating] = useState(false);
  const [associating, setAssociating] = useState<Array<{
    id: string;
    label: string;
  }> | null>(null);
  const [feedback, setFeedback] = useState('');
  const project =
    result.status === 'ready'
      ? result.data.projects.find((item) => item.id === id)
      : undefined;
  const goal =
    result.status === 'ready'
      ? result.data.goals.find((item) => item.id === project?.goalId)
      : undefined;
  const tasks =
    result.status === 'ready'
      ? orderedTasks(result.data.tasks.filter((task) => task.projectId === id))
      : [];
  const title =
    project?.title ??
    (result.status === 'ready' ? t.projectNotFound : t.project);
  useDetailHeading(title);
  function notify(message: string) {
    setFeedback(message);
    document
      .querySelector<HTMLElement>('main h1')
      ?.focus({ preventScroll: true });
  }
  return (
    <>
      <Link className="back-link" to="/projects">
        {t.backToProjects}
      </Link>
      {result.status === 'ready' && project ? (
        <DirectionActions
          kind="project"
          item={project}
          onEdit={() => setEditing({ project, goals: result.data.goals })}
          onFeedback={notify}
        >
          <PageHeader
            title={title}
            description={<WorkStatus item={project} />}
            descriptionVisible
          />
        </DirectionActions>
      ) : (
        <PageHeader title={title} description={t.projectFallbackDescription} />
      )}
      <DirectionQueryState result={result} />
      {result.status === 'ready' && !project && (
        <p>
          {t.projectMissing[0]}
          <Link to="/today">{t.today}</Link>
          {t.projectMissing[1]}
          <Link to="/planner">{t.planner}</Link>
          {t.projectMissing[2]}
        </p>
      )}
      {result.status === 'ready' && project && (
        <>
          {feedback && (
            <p className="form-feedback" role="status">
              {feedback}
            </p>
          )}
          {project.description && (
            <p className="direction-description">{project.description}</p>
          )}
          <p className="direction-parent">
            {goal ? (
              <>
                {t.goalLabel} <Link to={`/goals/${goal.id}`}>{goal.title}</Link>{' '}
                · {workStatusLabel(goal.status, true)}
              </>
            ) : (
              t.independentProject
            )}
          </p>
          <section
            className="task-section direction-section"
            aria-labelledby="project-tasks-heading"
          >
            <h2 id="project-tasks-heading">{t.projectTasks}</h2>
            <p className="direction-progress">{projectProgress(tasks)}</p>
            <ProgressTrack ratio={projectCompletionRatio(tasks)} />
            <p className="section-help">{t.projectHelp}</p>
            <div className="inline-actions">
              <Button variant="primary" onClick={() => setCreating(true)}>
                {t.addTask}
              </Button>
              <Button
                onClick={() =>
                  setAssociating(
                    result.data.tasks
                      .filter((task) => task.projectId !== id)
                      .map((task) => ({
                        id: task.id,
                        label: `${task.title} · ${taskText.status[task.status]} · ${task.projectId ? result.data.projects.find((parent) => parent.id === task.projectId)?.title : t.independent}`,
                      })),
                  )
                }
              >
                {t.associateExistingTask}
              </Button>
            </div>
            <p className="field-help">{t.newTasksUnscheduled}</p>
            {tasks.length ? (
              <ul className="task-list">
                {tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    today={today}
                    showProject={false}
                    showScheduledDate
                    onDeleted={() => setFeedback(t.taskDeleted)}
                    onMoved={() => setFeedback(t.taskMoved)}
                    onUpdated={() => setFeedback(t.taskUpdated)}
                  />
                ))}
              </ul>
            ) : (
              <p className="compact-empty">{t.noProjectTasks}</p>
            )}
          </section>
        </>
      )}
      {editing && (
        <DirectionEditor
          kind="project"
          editing
          initial={editing.project}
          goals={editing.goals}
          onClose={() => setEditing(undefined)}
          onSubmit={async (draft) => {
            await updateProject(db, id, projectChanges(editing.project, draft));
            setFeedback(t.projectUpdated);
          }}
        />
      )}
      {creating && (
        <TaskEditor
          title={t.addTask}
          submitLabel={t.addTask}
          initial={{ title: '', projectId: id }}
          onClose={() => setCreating(false)}
          onSubmit={async (draft) => {
            await createTask(db, draft);
            setFeedback(t.taskAdded);
          }}
        />
      )}
      {associating && (
        <AssociationDialog
          kind="task"
          options={associating}
          onClose={() => setAssociating(null)}
          onSubmit={async (taskId) => {
            await updateTask(db, taskId, { projectId: id });
            setFeedback(t.taskAssociated);
          }}
        />
      )}
    </>
  );
}
