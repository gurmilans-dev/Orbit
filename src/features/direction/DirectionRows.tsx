import { Link } from 'react-router';
import type { Goal, Project, Task } from '../../types/domain';
import { formatCalendarDate } from '../../lib/dates';
import {
  projectCompletionRatio,
  projectProgress,
  workStatusLabel,
} from './direction-rules';
import { ProgressTrack } from '../../components/ui/ProgressTrack';
import { Button } from '../../components/ui/Button';
import { useMessages } from '../../i18n/language-context';
import { directionMessages } from './direction-messages';
import {
  Archive,
  ArrowUpRight,
  CircleCheck,
  CircleDot,
  Pause,
} from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function WorkStatus({
  item,
  goal = false,
}: {
  item: Goal | Project;
  goal?: boolean;
}) {
  const status = item.status;
  return (
    <StatusBadge
      icon={
        status === 'completed'
          ? CircleCheck
          : status === 'paused'
            ? Pause
            : status === 'archived'
              ? Archive
              : CircleDot
      }
      tone={
        status === 'completed'
          ? 'success'
          : status === 'paused'
            ? 'warning'
            : status === 'active'
              ? 'info'
              : 'neutral'
      }
    >
      {workStatusLabel(status, goal)}
    </StatusBadge>
  );
}

export function GoalTimeframe({ goal }: { goal: Goal }) {
  const t = useMessages(directionMessages);
  return (
    <p className="field-help">
      {goal.horizon === 'long-term'
        ? t.longTerm
        : goal.horizon === 'short-term'
          ? t.shortTerm
          : t.noHorizon}
      {goal.targetDate
        ? t.target(
            formatCalendarDate(goal.targetDate, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            }),
          )
        : t.noTarget}
    </p>
  );
}

export function GoalRows({
  goals,
  projects,
}: {
  goals: Goal[];
  projects: Project[];
}) {
  const t = useMessages(directionMessages);
  return (
    <ul className="direction-list">
      {goals.map((goal) => (
        <li key={goal.id} className="direction-row">
          <h2>
            <Link to={`/goals/${goal.id}`}>
              {goal.title}
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </h2>
          <p className="direction-status">
            <WorkStatus item={goal} goal />
          </p>
          {goal.description && (
            <p className="direction-description">{goal.description}</p>
          )}
          <GoalTimeframe goal={goal} />
          <p className="field-help">
            {t.supportingCount(
              projects.filter((project) => project.goalId === goal.id).length,
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function ProjectRows({
  projects,
  goals,
  tasks,
  nested = false,
  onRemove,
  removing = false,
}: {
  projects: Project[];
  goals: Goal[];
  tasks: Task[];
  nested?: boolean;
  onRemove?: (id: string) => void;
  removing?: boolean;
}) {
  const t = useMessages(directionMessages);
  const Heading = nested ? 'h3' : 'h2';
  return (
    <ul className="direction-list">
      {projects.map((project) => {
        const goal = goals.find((item) => item.id === project.goalId);
        return (
          <li key={project.id} className="direction-row">
            <Heading>
              <Link to={`/projects/${project.id}`}>
                {project.title}
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </Heading>
            <p className="direction-status">
              <WorkStatus item={project} />
            </p>
            {project.description && (
              <p className="direction-description">{project.description}</p>
            )}
            <p className="field-help">
              {goal ? (
                <>
                  {t.goalLabel}{' '}
                  <Link to={`/goals/${goal.id}`}>{goal.title}</Link>
                  {goal.status !== 'active'
                    ? ` · ${workStatusLabel(goal.status, true)}`
                    : ''}
                </>
              ) : (
                t.independentProject
              )}
            </p>
            <p className="field-help">
              {projectProgress(
                tasks.filter((task) => task.projectId === project.id),
              )}
            </p>
            <ProgressTrack
              ratio={projectCompletionRatio(
                tasks.filter((task) => task.projectId === project.id),
              )}
            />
            {onRemove && (
              <Button
                variant="ghost"
                disabled={removing}
                aria-label={t.removeFromGoalLabel(project.title)}
                onClick={() => onRemove(project.id)}
              >
                {t.removeFromGoal}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
