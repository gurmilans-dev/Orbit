import { type ReactNode } from 'react';
import { useStorage } from '../../app/providers/storage-context';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { actionErrorMessage } from '../../lib/action-errors';
import { useMessages } from '../../i18n/language-context';
import { directionMessages } from './direction-messages';

export function DirectionGate({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { state } = useStorage();
  const t = useMessages(directionMessages);
  return state.status === 'ready' ? (
    children
  ) : (
    <>
      <PageHeader title={title} description={t.gateDescription} />
      <p>{state.status === 'opening' ? t.opening : t.reconnect}</p>
    </>
  );
}

export function DirectionQueryState({
  result,
}: {
  result: {
    status: 'loading' | 'ready' | 'error';
    error?: unknown;
    retry: () => void;
  };
}) {
  const t = useMessages(directionMessages);
  return result.status === 'loading' ? (
    <p role="status">{t.loading}</p>
  ) : result.status === 'error' ? (
    <div role="alert">
      <p>{actionErrorMessage(result.error)}</p>
      <Button onClick={result.retry}>{t.tryLoadingAgain}</Button>
    </div>
  ) : null;
}
