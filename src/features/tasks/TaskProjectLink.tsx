import { useCallback } from 'react';
import { Link } from 'react-router';
import { useDatabase } from '../../app/providers/storage-context';
import { readProject } from '../../db/repositories/projects';
import { useDatabaseQuery } from '../../lib/use-database-query';
import { Button } from '../../components/ui/Button';
import { workStatusLabel } from '../direction/direction-rules';
import { useMessages } from '../../i18n/language-context';
import { taskMessages } from './task-messages';

export function TaskProjectLink({ projectId }: { projectId: string }) {
  const db = useDatabase();
  const query = useCallback(() => readProject(db, projectId), [db, projectId]);
  const result = useDatabaseQuery(query);
  const t = useMessages(taskMessages);
  return result.status === 'ready' ? (
    <p className="field-help task-project">
      {result.data ? (
        <Link to={`/projects/${projectId}`}>
          {t.projectLink(result.data.title)}
          {result.data.status !== 'active'
            ? ` · ${workStatusLabel(result.data.status)}`
            : ''}
        </Link>
      ) : (
        t.linkedUnavailable
      )}
    </p>
  ) : result.status === 'loading' ? (
    <p className="field-help">{t.loadingProjectContext}</p>
  ) : (
    <div className="field-help" role="alert">
      <p>{t.projectContextUnavailable}</p>
      <Button variant="ghost" onClick={result.retry}>
        {t.retryProjectContext}
      </Button>
    </div>
  );
}
