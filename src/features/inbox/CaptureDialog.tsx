import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { QuickCapture } from './QuickCapture';
import { useMessages } from '../../i18n/language-context';
import { inboxMessages } from './inbox-messages';

/** Global capture: the same Inbox form, reachable from every screen. */
export function CaptureDialog({ onClose }: { onClose: () => void }) {
  const t = useMessages(inboxMessages);
  const [hasDraft, setHasDraft] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const requestClose = () => {
    if (hasDraft) setConfirming(true);
    else onClose();
  };
  return (
    <Dialog title={t.dialogTitle} onClose={requestClose}>
      <div className="capture-dialog">
        <p className="dialog-description">
          {t.dialogBefore}
          <Link to="/inbox" onClick={onClose}>
            {t.title}
          </Link>
          {t.dialogAfter}
        </p>
        <QuickCapture autoFocus onDraftChange={setHasDraft} />
        {confirming && (
          <div className="discard-notice">
            <p>{t.discardPrompt}</p>
            <div className="inline-actions">
              <Button onClick={() => setConfirming(false)}>
                {t.keepWriting}
              </Button>
              <Button className="button-danger" onClick={onClose}>
                {t.discard}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
