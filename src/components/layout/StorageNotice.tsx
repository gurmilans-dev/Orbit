import { CircleAlert } from 'lucide-react';
import { useStorage } from '../../app/providers/storage-context';
import { Button } from '../ui/Button';
import { defineMessages } from '../../i18n/active';
import { commonMessages } from '../../i18n/common';
import { translateMessage } from '../../i18n/errors';
import { useMessages } from '../../i18n/language-context';

const messages = defineMessages(
  {
    opening: 'Opening local storage…',
    unavailable: 'Local data is unavailable',
    kept: 'Orbit has not cleared or replaced your data.',
  },
  {
    opening: 'Apertura dell’archivio locale…',
    unavailable: 'I dati locali non sono disponibili',
    kept: 'Orbit non ha cancellato né sostituito i tuoi dati.',
  },
);

export function StorageNotice() {
  const { state, retry } = useStorage();
  const t = useMessages(messages);
  const common = useMessages(commonMessages);
  if (state.status === 'ready') return null;
  if (state.status === 'opening')
    return (
      <p role="status" className="storage-opening">
        {t.opening}
      </p>
    );
  return (
    <div className="storage-notice" role="alert">
      <CircleAlert size={20} aria-hidden="true" />
      <div>
        <strong>{t.unavailable}</strong>
        <p>
          {translateMessage(state.message)} {t.kept}
        </p>
      </div>
      {state.status === 'error' && (
        <Button onClick={retry}>{common.tryAgain}</Button>
      )}
    </div>
  );
}
