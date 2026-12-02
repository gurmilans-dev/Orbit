import { defineMessages } from '../i18n/active';
export const notificationMessages = defineMessages(
  {
    title: 'Appointment notifications',
    intro:
      'Choose notifications on this device. Other devices keep their own choice.',
    enable: 'Enable on this device',
    disable: 'Disable on this device',
    test: 'Send test notification',
    testing: 'Sending test notification…',
    saving: 'Updating notifications…',
    error: {
      push_auth_failed:
        'The push service rejected the server credentials (401/403). Check the server VAPID keys/contact and restart both API and worker. If the keys changed, disable and enable notifications again.',
      push_subscription_expired:
        'This device’s push subscription is missing or expired. Disable notifications here, then enable them again.',
      push_key_changed:
        'This device uses a different push key. Disable notifications here, then enable them again to reconnect.',
      push_not_enabled:
        'This device is no longer registered for push. Disable notifications here, then enable them again.',
      push_device_limit:
        'This account already has notifications enabled on ten devices. Disable them on an unused device before adding another.',
      push_not_configured:
        'The server has no push keys configured. Configure VAPID and restart the API and notification worker.',
      push_permission_denied:
        'Notification permission is blocked. Allow it in your browser or phone settings, then enable this device again.',
      push_worker_not_ready:
        'The app is not ready for push yet. Wait for offline setup, close Orbit completely and reopen it.',
      push_unsupported:
        'Push is unavailable in this browser. On iPhone/iPad, open Orbit from its Home Screen icon.',
      push_offline:
        'Connect to the internet and Tailscale before testing notifications.',
      connection_failed:
        'Orbit could not reach its server. Check Tailscale and that the PC/backend are running.',
      push_transport_failed:
        'The Orbit server could not connect to the push service. Check its internet connection and the API terminal, then retry.',
      push_service_unavailable:
        'The push service is temporarily unavailable. Wait and try again.',
      push_provider_rate_limited:
        'The push service is limiting requests. Wait a few minutes before trying again.',
      push_delivery_failed:
        'The push service rejected the test. Check the diagnostic category in the API terminal.',
      too_many_requests: 'Too many tests. Wait a minute before trying again.',
      request_timeout:
        'The notification request timed out. Check the connection to Orbit and try again.',
      sign_in_required:
        'Your session expired. Sign in again, then enable notifications on this device.',
      verification_required:
        'Verify your account email before enabling push notifications.',
      account_changed:
        'The active account changed. Sign in to the intended account and enable notifications again.',
      csrf_failed:
        'The session changed. Reload Orbit and retry; if needed, sign in again.',
      invalid_request:
        'The browser subscription was not accepted. Disable notifications here, then enable them again.',
      invalid_push_endpoint:
        'The browser returned an unsupported push address. Disable notifications here, then enable them again.',
      server_unavailable:
        'Orbit’s notification service is unavailable. Check the API terminal and database connection.',
      unknown:
        'The notification action failed. Retry; if it continues, disable and enable notifications on this device.',
    },
    guest:
      'A verified account is required for push. In-app reminders work while Orbit is open.',
    unsupported:
      'Push is not available here. On iPhone/iPad, install Orbit on the Home Screen first. In-app reminders remain available.',
    unconfigured:
      'Push is not configured on this server. In-app reminders remain available.',
    denied:
      'Notifications are blocked. Change the permission in your browser settings to enable them.',
    off: 'Push notifications are off on this device.',
    preparing: 'Preparing notifications on this device…',
    permission: 'Browser permission',
    granted: 'Allowed',
    default: 'Not requested',
    deniedPermission: 'Blocked',
    on: 'Push notifications are enabled on this device.',
    online:
      'Connect to enable or test push notifications. Disabling takes effect locally even offline.',
    privacy:
      'Notifications show a generic reminder. Appointment titles, contacts and links stay inside Orbit.',
    sent: 'The push service accepted the test. Delivery depends on the device and operating system.',
    disabled:
      'Notifications disabled on this device. Any pending server revocation will be retried online.',
    failed:
      'The notification setting could not be saved. Check your connection, permission and account, then try again.',
    local: 'Appointment reminder',
    view: 'View appointment',
    dismiss: 'Dismiss',
    retry: 'Try again',
    localError:
      'Local reminders could not be checked. Try again; your appointments have been kept.',
  },
  {
    title: 'Notifiche degli appuntamenti',
    intro:
      'Scegli le notifiche su questo dispositivo. Gli altri dispositivi mantengono la propria scelta.',
    enable: 'Attiva su questo dispositivo',
    disable: 'Disattiva su questo dispositivo',
    test: 'Invia notifica di prova',
    testing: 'Invio notifica di prova…',
    saving: 'Aggiornamento notifiche…',
    error: {
      push_auth_failed:
        'Il servizio push ha rifiutato le credenziali del server (401/403). Controlla chiavi e contatto VAPID, poi riavvia API e worker. Se le chiavi sono cambiate, disattiva e riattiva le notifiche.',
      push_subscription_expired:
        'L’iscrizione push di questo dispositivo manca o è scaduta. Disattiva le notifiche qui, poi riattivale.',
      push_key_changed:
        'Il dispositivo usa una chiave push diversa. Disattiva le notifiche qui, poi riattivale per ricollegarlo.',
      push_not_enabled:
        'Il dispositivo non risulta più registrato per i push. Disattiva le notifiche qui, poi riattivale.',
      push_device_limit:
        'Questo account ha già le notifiche attive su dieci dispositivi. Disattivale su un dispositivo inutilizzato prima di aggiungerne un altro.',
      push_not_configured:
        'Sul server mancano le chiavi push. Configura VAPID e riavvia API e worker delle notifiche.',
      push_permission_denied:
        'Il permesso per le notifiche è bloccato. Consentile nelle impostazioni del browser o telefono, poi riattiva questo dispositivo.',
      push_worker_not_ready:
        'L’app non è ancora pronta per i push. Attendi la preparazione offline, chiudi completamente Orbit e riaprilo.',
      push_unsupported:
        'I push non sono disponibili in questo browser. Su iPhone/iPad apri Orbit dall’icona nella schermata Home.',
      push_offline:
        'Connettiti a internet e a Tailscale prima di provare le notifiche.',
      connection_failed:
        'Orbit non riesce a raggiungere il server. Controlla Tailscale e che PC e backend siano accesi.',
      push_transport_failed:
        'Il server Orbit non riesce a collegarsi al servizio push. Controlla la sua connessione internet e il terminale API, poi riprova.',
      push_service_unavailable:
        'Il servizio push è temporaneamente non disponibile. Attendi e riprova.',
      push_provider_rate_limited:
        'Il servizio push sta limitando le richieste. Attendi qualche minuto prima di riprovare.',
      push_delivery_failed:
        'Il servizio push ha rifiutato la prova. Controlla la categoria diagnostica nel terminale API.',
      too_many_requests: 'Troppe prove. Attendi un minuto prima di riprovare.',
      request_timeout:
        'La richiesta di notifica è scaduta. Controlla la connessione a Orbit e riprova.',
      sign_in_required:
        'La sessione è scaduta. Accedi di nuovo, poi attiva le notifiche su questo dispositivo.',
      verification_required:
        'Verifica l’email dell’account prima di attivare i push.',
      account_changed:
        'L’account attivo è cambiato. Accedi all’account desiderato e riattiva le notifiche.',
      csrf_failed:
        'La sessione è cambiata. Ricarica Orbit e riprova; se necessario, accedi di nuovo.',
      invalid_request:
        'L’iscrizione del browser non è stata accettata. Disattiva le notifiche qui, poi riattivale.',
      invalid_push_endpoint:
        'Il browser ha fornito un indirizzo push non supportato. Disattiva le notifiche qui, poi riattivale.',
      server_unavailable:
        'Il servizio notifiche di Orbit non è disponibile. Controlla il terminale API e la connessione al database.',
      unknown:
        'L’operazione sulle notifiche non è riuscita. Riprova; se continua, disattiva e riattiva le notifiche su questo dispositivo.',
    },
    guest:
      'Per i push serve un account verificato. I promemoria interni funzionano mentre Orbit è aperto.',
    unsupported:
      'I push non sono disponibili qui. Su iPhone/iPad installa prima Orbit nella schermata Home. I promemoria interni restano disponibili.',
    unconfigured:
      'I push non sono configurati su questo server. I promemoria interni restano disponibili.',
    denied:
      'Le notifiche sono bloccate. Per attivarle, cambia il permesso nelle impostazioni del browser.',
    off: 'Le notifiche push sono disattivate su questo dispositivo.',
    preparing: 'Preparazione delle notifiche su questo dispositivo…',
    permission: 'Permesso del browser',
    granted: 'Consentito',
    default: 'Non richiesto',
    deniedPermission: 'Bloccato',
    on: 'Le notifiche push sono attive su questo dispositivo.',
    online:
      'Connettiti per attivare o provare i push. La disattivazione ha effetto locale anche offline.',
    privacy:
      'Le notifiche mostrano un promemoria generico. Titoli, contatti e link restano dentro Orbit.',
    sent: 'Il servizio push ha accettato la prova. La consegna dipende dal dispositivo e dal sistema operativo.',
    disabled:
      'Notifiche disattivate su questo dispositivo. L’eventuale revoca sul server verrà ritentata online.',
    failed:
      'Impossibile salvare le impostazioni delle notifiche. Controlla connessione, permesso e account, poi riprova.',
    local: 'Promemoria appuntamento',
    view: 'Vedi appuntamento',
    dismiss: 'Chiudi',
    retry: 'Riprova',
    localError:
      'Impossibile controllare i promemoria locali. Riprova; gli appuntamenti sono stati conservati.',
  },
);
