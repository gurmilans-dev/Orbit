import { defineMessages } from '../../i18n/active';
export const accountMessages = defineMessages(
  {
    heading: 'Account & synchronization',
    intro: 'Your Orbit, on your phone and computer. An account is optional.',
    guest: 'Using this device without an account',
    guestHelp:
      'Your guest workspace stays on this device. Signing in opens a separate workspace.',
    login: 'Sign in',
    register: 'Create account',
    forgot: 'Forgot password?',
    email: 'Email address',
    password: 'Password',
    passwordHelp: 'Use 12–128 characters.',
    recover: 'Send recovery email',
    reset: 'Set new password',
    verify: 'Verify email',
    resend: 'Resend verification email',
    sent: 'Verification email accepted for sending. Check your inbox and spam folder.',
    checkEmail: 'Check your email',
    registrationSent:
      'Registration request completed. Check your email to verify a new account, or sign in if you already registered.',
    recoverySent:
      'Request received. If an account exists for this address, you will receive a recovery link shortly. Check spam too; wait a few minutes before trying again.',
    registrationHelp:
      'Open the verification link to complete a new account. Already registered? Sign in or recover your password.',
    inboxHelp: 'Check your spam folder too. Delivery can take a few minutes.',
    close: 'Close',
    pending: {
      login: 'Signing in…',
      register: 'Creating account and sending email…',
      forgot: 'Sending recovery email…',
      verify: 'Verifying email…',
      reset: 'Changing password…',
      resend: 'Sending verification email…',
    },
    verified: 'Email verified. Sign in to synchronize your workspace.',
    resetDone: 'Password changed. Sign in again on your devices.',
    signOut: 'Sign out',
    signOutTitle: 'Leave this account’s workspace?',
    signOutHelp:
      'This hides the account on this device and opens your guest workspace. Cached records and unsent changes are preserved. Sign in to the same account to continue them.',
    syncNow: 'Sync now',
    details: 'Synchronization details',
    limitHelp:
      'Your unsent changes remain on this device. Review existing conflicts, or ask the server administrator to check account and upload limits before retrying.',
    status: {
      local: 'Saved locally',
      syncing: 'Syncing…',
      synced: 'Synced',
      offline: 'Offline · changes stay on this device',
      signIn: 'Sign-in required · local changes preserved',
      conflicts: 'Conflicts need your review',
      verification: 'Verify your email to synchronize',
      error: 'Sync unavailable · local changes preserved',
      updateRequired:
        'Update Orbit and its server to sync. Local edits are saved.',
      limited: 'Server limit reached · local changes preserved',
    },
    migration: 'Bring your guest data',
    migrationHelp:
      'Review a copy of this device’s guest workspace. The original stays intact. Matching cloud records are compared; differences require your decision.',
    reviewCopy: 'Review guest data',
    copyTitle: 'Copy guest data into this account?',
    copy: 'Copy reviewed data',
    device: 'This device’s changes',
    synced: 'Synced changes',
    keepDevice: 'Keep this device’s changes',
    keepSynced: 'Keep synced changes',
    conflictTitle: 'Compare changes',
    conflictHelp:
      'Both versions are preserved. Your choice applies to this transaction and is checked against the latest synced version. Later edits remain queued.',
    conflicts: 'Changes to review',
    compare: 'Compare',
    deleted: 'Deleted / absent',
    field: 'Field',
    relationship:
      'A related record changed. Review its references before keeping this device’s version.',
    copySummary: (total: number, matching: number) =>
      `Guest records: ${total} · Matching identifiers in this account: ${matching}. Existing records will not be silently overwritten.`,
    copied: 'Guest copy queued. Differences appear in Changes to review.',
    accountRestoreTitle: 'Replace account data on all devices?',
    accountRestoreHelp:
      'This replaces the entire account workspace across your devices. Export a backup first. You must be online, fully synchronized and have no conflicts. Other devices will receive this replacement.',
    accountRestore: 'Replace account data',
    restoreBlocked:
      'Connect, finish synchronization and resolve conflicts before replacing account data. Your current data has been preserved.',
    error: {
      email_delivery_failed:
        'The server could not send the email. Retry with the same details, or sign in and request a new link. Check server SMTP settings if this continues.',
      request_timeout:
        'The server is taking too long. Check the connection and try again. If you were registering, use the same email and password.',
      invalid_backup:
        'This backup contains invalid relationships or future habit dates. Your account data was preserved.',
      invalid_credentials: 'Email or password is incorrect.',
      sign_in_required: 'Sign in again. Your local work is preserved.',
      account_changed:
        'The active account changed. Sign in to this account again.',
      verification_required: 'Verify your email before synchronizing.',
      csrf_failed: 'The session changed. Try signing in again.',
      token_expired:
        'This link expired or was already used. Request a new email.',
      too_many_requests: 'Too many attempts. Wait a minute and try again.',
      server_unavailable:
        'The server is unavailable. Your local work is preserved.',
      connection_required:
        'Connect to the internet to sign in or switch accounts.',
      invalid_request: 'Check the email and password requirements.',
      workspace_changed:
        'Another device changed the account. Synchronize and review the replacement again.',
      payload_too_large: 'This data exceeds the synchronization size limit.',
      account_data_limit:
        'The account data limit has been reached. Local changes are preserved. Ask the server administrator to review the limits.',
      account_history_limit:
        'The account synchronization history limit has been reached. Local changes are preserved. Ask the server administrator to increase the history budget.',
      account_conflict_limit:
        'Review existing conflicts before uploading more conflicting changes. Local changes are preserved.',
      sync_group_limit:
        'This transaction exceeds the server synchronization limit. It remains on this device; ask the server administrator to review the limit.',
      session_limit:
        'The account has reached its device session limit. Sign out on an unused device or wait for a session to expire.',
      unknown:
        'The action could not finish. Your local work is preserved. Try again.',
    },
  },
  {
    heading: 'Account e sincronizzazione',
    intro: 'Il tuo Orbit, su telefono e computer. L’account è facoltativo.',
    guest: 'Uso di questo dispositivo senza account',
    guestHelp:
      'Lo spazio ospite resta su questo dispositivo. L’accesso apre uno spazio separato.',
    login: 'Accedi',
    register: 'Crea account',
    forgot: 'Password dimenticata?',
    email: 'Indirizzo email',
    password: 'Password',
    passwordHelp: 'Usa 12–128 caratteri.',
    recover: 'Invia email di recupero',
    reset: 'Imposta nuova password',
    verify: 'Verifica email',
    resend: 'Invia di nuovo l’email di verifica',
    sent: 'Email di verifica accettata per l’invio. Controlla la posta in arrivo e lo spam.',
    checkEmail: 'Controlla la tua email',
    registrationSent:
      'Richiesta di registrazione completata. Controlla l’email per verificare un nuovo account, oppure accedi se sei già registrato.',
    recoverySent:
      'Richiesta ricevuta. Se esiste un account con questo indirizzo, riceverai a breve un link di recupero. Controlla anche lo spam; attendi qualche minuto prima di riprovare.',
    registrationHelp:
      'Apri il link di verifica per completare un nuovo account. Sei già registrato? Accedi o recupera la password.',
    inboxHelp:
      'Controlla anche lo spam. La consegna può richiedere qualche minuto.',
    close: 'Chiudi',
    pending: {
      login: 'Accesso in corso…',
      register: 'Creazione account e invio email…',
      forgot: 'Invio email di recupero…',
      verify: 'Verifica email in corso…',
      reset: 'Modifica password…',
      resend: 'Invio email di verifica…',
    },
    verified: 'Email verificata. Accedi per sincronizzare il tuo spazio.',
    resetDone: 'Password modificata. Accedi di nuovo sui tuoi dispositivi.',
    signOut: 'Esci',
    signOutTitle: 'Uscire dallo spazio di questo account?',
    signOutHelp:
      'Nasconde l’account su questo dispositivo e apre lo spazio ospite. I dati locali e le modifiche non inviate vengono conservati. Accedi allo stesso account per riprenderli.',
    syncNow: 'Sincronizza ora',
    details: 'Dettagli sincronizzazione',
    limitHelp:
      'Le modifiche non inviate restano su questo dispositivo. Rivedi i conflitti esistenti oppure chiedi al gestore del server di controllare i limiti dell’account e dei caricamenti prima di riprovare.',
    status: {
      local: 'Salvato localmente',
      syncing: 'Sincronizzazione…',
      synced: 'Sincronizzato',
      offline: 'Offline · le modifiche restano su questo dispositivo',
      signIn: 'Accesso richiesto · modifiche locali conservate',
      conflicts: 'Conflitti da rivedere',
      verification: 'Verifica l’email per sincronizzare',
      error: 'Sincronizzazione non disponibile · modifiche locali conservate',
      updateRequired:
        'Aggiorna Orbit e il server per sincronizzare. Le modifiche sono salvate sul dispositivo.',
      limited: 'Limite del server raggiunto · modifiche locali conservate',
    },
    migration: 'Porta i tuoi dati ospite',
    migrationHelp:
      'Rivedi una copia dello spazio ospite di questo dispositivo. L’originale resta intatto. I dati già sincronizzati vengono confrontati; le differenze richiedono una tua scelta.',
    reviewCopy: 'Rivedi dati ospite',
    copyTitle: 'Copiare i dati ospite in questo account?',
    copy: 'Copia dati verificati',
    device: 'Modifiche di questo dispositivo',
    synced: 'Modifiche sincronizzate',
    keepDevice: 'Mantieni le modifiche di questo dispositivo',
    keepSynced: 'Mantieni le modifiche sincronizzate',
    conflictTitle: 'Confronta le modifiche',
    conflictHelp:
      'Entrambe le versioni sono conservate. La scelta riguarda questa transazione e viene verificata rispetto all’ultima versione sincronizzata. Le modifiche successive restano in coda.',
    conflicts: 'Modifiche da rivedere',
    compare: 'Confronta',
    deleted: 'Eliminato / assente',
    field: 'Campo',
    relationship:
      'Un dato collegato è cambiato. Rivedi i riferimenti prima di mantenere la versione di questo dispositivo.',
    copySummary: (total: number, matching: number) =>
      `Elementi ospite: ${total} · Identificativi corrispondenti in questo account: ${matching}. I dati esistenti non vengono sovrascritti senza una tua scelta.`,
    copied:
      'Copia ospite in coda. Le differenze appariranno in Modifiche da rivedere.',
    accountRestoreTitle:
      'Sostituire i dati dell’account su tutti i dispositivi?',
    accountRestoreHelp:
      'Sostituisce l’intero spazio dell’account su tutti i dispositivi. Esporta prima un backup. Devi essere online, con sincronizzazione completata e senza conflitti. Gli altri dispositivi riceveranno questa sostituzione.',
    accountRestore: 'Sostituisci dati account',
    restoreBlocked:
      'Connettiti, completa la sincronizzazione e risolvi i conflitti prima di sostituire i dati dell’account. I dati attuali sono conservati.',
    error: {
      email_delivery_failed:
        'Il server non è riuscito a inviare l’email. Riprova con gli stessi dati, oppure accedi e richiedi un nuovo link. Se continua, controlla SMTP sul server.',
      request_timeout:
        'Il server sta impiegando troppo tempo. Controlla la connessione e riprova. Se stavi creando un account, usa la stessa email e password.',
      invalid_backup:
        'Il backup contiene collegamenti non validi o date future per le abitudini. I dati dell’account sono conservati.',
      invalid_credentials: 'Email o password non corrette.',
      sign_in_required: 'Accedi di nuovo. Le modifiche locali sono conservate.',
      account_changed:
        'L’account attivo è cambiato. Accedi di nuovo a questo account.',
      verification_required: 'Verifica l’email prima di sincronizzare.',
      csrf_failed: 'La sessione è cambiata. Prova ad accedere di nuovo.',
      token_expired:
        'Il link è scaduto o già utilizzato. Richiedi una nuova email.',
      too_many_requests: 'Troppi tentativi. Attendi un minuto e riprova.',
      server_unavailable:
        'Il server non è disponibile. Le modifiche locali sono conservate.',
      connection_required:
        'Connettiti a internet per accedere o cambiare account.',
      invalid_request: 'Controlla l’email e i requisiti della password.',
      workspace_changed:
        'Un altro dispositivo ha modificato l’account. Sincronizza e rivedi la sostituzione.',
      payload_too_large: 'Questi dati superano il limite di sincronizzazione.',
      account_data_limit:
        'È stato raggiunto il limite dei dati dell’account. Le modifiche locali sono conservate. Chiedi al gestore del server di rivedere i limiti.',
      account_history_limit:
        'È stato raggiunto il limite dello storico di sincronizzazione. Le modifiche locali sono conservate. Chiedi al gestore del server di aumentare il budget dello storico.',
      account_conflict_limit:
        'Rivedi i conflitti esistenti prima di caricare altre modifiche in conflitto. Le modifiche locali sono conservate.',
      sync_group_limit:
        'Questa transazione supera il limite di sincronizzazione del server. Resta su questo dispositivo; chiedi al gestore del server di rivedere il limite.',
      session_limit:
        'L’account ha raggiunto il limite di sessioni sui dispositivi. Esci da un dispositivo inutilizzato oppure attendi la scadenza di una sessione.',
      unknown:
        'L’operazione non è riuscita. Le modifiche locali sono conservate. Riprova.',
    },
  },
);
