import { matchesSearch } from '../../lib/collection-search';
import { useState } from 'react';
import { Link } from 'react-router';
import { useDatabase } from '../../app/providers/storage-context';
import { createGoal } from '../../db/repositories/goals';
import { createProject } from '../../db/repositories/projects';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { DirectionEditor } from './DirectionEditor';
import { DirectionGate, DirectionQueryState } from './DirectionState';
import { GoalRows, ProjectRows } from './DirectionRows';
import { useWorkData } from './use-direction-data';
import type { Goal } from '../../types/domain';
import { useMessages } from '../../i18n/language-context';
import { directionMessages } from './direction-messages';
import {
  CollectionSearch,
  SearchEmpty,
} from '../../components/ui/CollectionSearch';

export function GoalsPage() {
  const t = useMessages(directionMessages);
  return (
    <DirectionGate title={t.goals}>
      <DirectionOverview kind="goal" />
    </DirectionGate>
  );
}
export function ProjectsPage() {
  const t = useMessages(directionMessages);
  return (
    <DirectionGate title={t.projects}>
      <DirectionOverview kind="project" />
    </DirectionGate>
  );
}

function DirectionOverview({ kind }: { kind: 'goal' | 'project' }) {
  const db = useDatabase();
  const t = useMessages(directionMessages);
  const result = useWorkData();
  const [view, setView] = useState('active');
  const [creating, setCreating] = useState<Goal[] | null>(null);
  const [feedback, setFeedback] = useState('');
  const [search, setSearch] = useState('');
  const isGoal = kind === 'goal';
  const title = isGoal ? t.goals : t.projects;
  const views = [
    ['active', t.views.active],
    ['completed', isGoal ? t.views.achieved : t.views.completed],
    ['archived', t.views.archived],
    ...(!isGoal ? [['independent', t.views.independent]] : []),
  ];
  const matches = (status: string) =>
    view === 'active'
      ? status === 'active' || status === 'paused'
      : status === view;
  const goals =
    result.status === 'ready'
      ? result.data.goals.filter((goal) => matches(goal.status))
      : [];
  const projects =
    result.status === 'ready'
      ? result.data.projects.filter((project) =>
          view === 'independent' ? !project.goalId : matches(project.status),
        )
      : [];
  const shownGoals = goals.filter((item) =>
    matchesSearch(search, item.title, item.description),
  );
  const shownProjects = projects.filter((item) =>
    matchesSearch(search, item.title, item.description),
  );
  return (
    <>
      <PageHeader
        title={title}
        description={isGoal ? t.goalsDescription : t.projectsDescription}
      />
      <div className="collection-toolbar">
        <CollectionSearch value={search} onChange={setSearch} />
        <div className="inline-actions direction-overview-actions">
          <Button
            variant="primary"
            disabled={result.status !== 'ready'}
            onClick={() => {
              if (result.status === 'ready') setCreating(result.data.goals);
            }}
          >
            {t.create[kind]}
          </Button>
          <Link to={isGoal ? '/projects' : '/goals'}>
            {isGoal ? t.viewProjects : t.viewGoals}
          </Link>
        </div>
      </div>
      <div
        className="view-controls"
        role="group"
        aria-label={t.viewLabel(title)}
      >
        {views.map(([value, label]) => (
          <Button
            key={value}
            variant="ghost"
            aria-pressed={view === value}
            onClick={() => {
              if (value) setView(value);
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      {feedback && (
        <p role="status" className="form-feedback">
          {feedback}
        </p>
      )}
      <DirectionQueryState result={result} />
      {result.status === 'ready' && (
        <>
          {isGoal ? (
            shownGoals.length ? (
              <GoalRows goals={shownGoals} projects={result.data.projects} />
            ) : search ? (
              <SearchEmpty />
            ) : (
              <p className="compact-empty">
                {view === 'active'
                  ? t.emptyGoalsActive
                  : view === 'completed'
                    ? t.emptyGoalsAchieved
                    : t.emptyGoalsArchived}
              </p>
            )
          ) : shownProjects.length ? (
            <ProjectRows
              projects={shownProjects}
              goals={result.data.goals}
              tasks={result.data.tasks}
            />
          ) : search ? (
            <SearchEmpty />
          ) : (
            <p className="compact-empty">
              {view === 'active'
                ? t.emptyProjectsActive
                : view === 'completed'
                  ? t.emptyProjectsCompleted
                  : view === 'independent'
                    ? t.emptyProjectsIndependent
                    : t.emptyProjectsArchived}
            </p>
          )}
        </>
      )}
      {creating &&
        (isGoal ? (
          <DirectionEditor
            kind="goal"
            onClose={() => setCreating(null)}
            onSubmit={async (draft) => {
              await createGoal(db, draft);
              setView('active');
              setFeedback(t.goalCreated);
            }}
          />
        ) : (
          <DirectionEditor
            kind="project"
            goals={creating}
            onClose={() => setCreating(null)}
            onSubmit={async (draft) => {
              await createProject(db, draft);
              setView('active');
              setFeedback(t.projectCreated);
            }}
          />
        ))}
    </>
  );
}
