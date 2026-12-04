import { activeLanguage } from './active';

/**
 * Italian wording for messages raised by validation, persistence and backup code.
 * Those layers keep English messages (tests and logs rely on them); the
 * interface translates them at display time. Unknown messages fall back to English.
 */
const IT: Record<string, string> = {
  'Use an HTTP or HTTPS link without embedded credentials.':
    'Usa un link HTTP o HTTPS senza credenziali incorporate.',
  'Choose different reminder times.':
    'Scegli anticipi diversi per i promemoria.',
  'Appointment extras require backup format 7.':
    'I nuovi dettagli degli appuntamenti richiedono il formato di backup 7.',
  'Resource identifiers must be unique.':
    'Le risorse devono avere identificatori diversi.',
  'Contact identifiers must be unique.':
    'I contatti devono avere identificatori diversi.',
  'Reminder identifiers must be unique.':
    'I promemoria devono avere identificatori diversi.',

  'The favourite could not be saved. Please try again.':
    'Non è stato possibile salvare il preferito. Riprova.',
  'Task favourites require backup format 6.':
    'I preferiti richiedono il formato di backup 6.',
  'Use a location of up to 160 Unicode characters without control characters.':
    'Inserisci un luogo di massimo 160 caratteri Unicode senza caratteri di controllo.',
  'Appointment locations require backup format 8.':
    'I luoghi degli appuntamenti richiedono il formato di backup 8.',
  // Validation
  'Use a valid date in YYYY-MM-DD format':
    'Usa una data valida nel formato AAAA-MM-GG',
  'Enter a title': 'Inserisci un titolo',
  'Only completed tasks must have a completion timestamp':
    'Solo le attività completate possono avere un orario di completamento',
  'Enter something to capture': 'Scrivi qualcosa da annotare',
  'Daily priorities must be unique':
    'Le priorità del giorno devono essere diverse',
  'Choose each weekday once':
    'Scegli ogni giorno della settimana una sola volta',
  'Choose at least one weekday': 'Scegli almeno un giorno della settimana',
  'Choose a target from 1 to 7': 'Scegli un obiettivo da 1 a 7',
  'Only archived habits must have an archive timestamp':
    'Solo le abitudini archiviate possono avere una data di archiviazione',
  'Use a canonical UTC timestamp within years 1–9999':
    'Usa un orario UTC valido tra gli anni 1 e 9999',
  'Choose a valid IANA timezone': 'Scegli un fuso orario IANA valido',
  'The end must be later than the start.': 'La fine deve essere dopo l’inizio.',
  'Choose the Monday that starts the week':
    'Scegli il lunedì con cui inizia la settimana',
  'Weekly redemptions need a Monday; one-time redemptions use once':
    'I riscatti settimanali richiedono un lunedì; quelli unici usano “once”',
  'Check the form values.': 'Controlla i valori del modulo.',
  'The action could not be completed. Please try again.':
    'Non è stato possibile completare l’azione. Riprova.',
  'Choose an existing habit, goal or project for this reward.':
    'Scegli un’abitudine, un obiettivo o un progetto esistente per questa ricompensa.',
  'Choose an existing task.': 'Scegli un’attività esistente.',
  'Choose an existing project.': 'Scegli un progetto esistente.',
  'Restore this item as active before changing its status.':
    'Ripristina questo elemento come attivo prima di cambiarne lo stato.',
  'Reopen this item before pausing it.':
    'Riapri questo elemento prima di metterlo in pausa.',
  'Your timezone changed while this form was open. Close and reopen it before changing appointment times. Your input has been kept.':
    'Il fuso orario è cambiato mentre il modulo era aperto. Chiudilo e riaprilo prima di modificare gli orari dell’appuntamento. Quanto inserito è stato conservato.',
  'Choose a valid date.': 'Scegli una data valida.',
  'Enter a valid time.': 'Inserisci un orario valido.',
  'This local time does not exist because the clocks move forward. Choose another time.':
    'Questo orario non esiste perché le lancette vanno avanti. Scegli un altro orario.',
  'This time occurs twice. Choose the first or second occurrence.':
    'Questo orario si ripete due volte. Scegli la prima o la seconda occorrenza.',
  'Choose a valid calendar interval.': 'Scegli un intervallo di date valido.',
  // Storage
  'Your local data was opened by a newer version of Orbit. Open the newer version to continue.':
    'I tuoi dati locali sono stati aperti da una versione più recente di Orbit. Apri quella versione per continuare.',
  'Your browser has run out of storage space. Free some space, then try again.':
    'Il browser ha esaurito lo spazio di archiviazione. Libera un po’ di spazio, poi riprova.',
  'Your browser could not open local storage. Check its storage permissions, then try again.':
    'Il browser non è riuscito ad aprire l’archivio locale. Controlla i permessi di archiviazione, poi riprova.',
  'Another Orbit tab is holding local storage open. Close that tab to continue.':
    'Un’altra scheda di Orbit sta usando l’archivio locale. Chiudi quella scheda per continuare.',
  'Local storage changed in another tab. Reload this page to reconnect safely.':
    'L’archivio locale è cambiato in un’altra scheda. Ricarica questa pagina per riconnetterti in sicurezza.',
  // Tasks
  'The task could not be saved. Existing records have not been replaced.':
    'Non è stato possibile salvare l’attività. I dati esistenti non sono stati sostituiti.',
  'The task could not be read. Its stored record has not been changed.':
    'Non è stato possibile leggere l’attività. I dati salvati non sono stati modificati.',
  'This task no longer exists. Reload the list to continue.':
    'Questa attività non esiste più. Ricarica l’elenco per continuare.',
  'The task could not be updated. Your previous record is unchanged.':
    'Non è stato possibile aggiornare l’attività. La versione precedente è invariata.',
  'The task status could not be saved. Please try again.':
    'Non è stato possibile salvare lo stato dell’attività. Riprova.',
  'The task could not be deleted. Please try again.':
    'Non è stato possibile eliminare l’attività. Riprova.',
  // Goals and projects
  'This goal no longer exists. Choose another goal.':
    'Questo obiettivo non esiste più. Scegline un altro.',
  'The goal could not be saved. Keep your draft and try again.':
    'Non è stato possibile salvare l’obiettivo. Conserva la bozza e riprova.',
  'The goal could not be updated. Its previous details are unchanged.':
    'Non è stato possibile aggiornare l’obiettivo. I dettagli precedenti sono invariati.',
  'The goal status could not be saved. Please try again.':
    'Non è stato possibile salvare lo stato dell’obiettivo. Riprova.',
  'The goal could not be deleted. The goal and its project associations are unchanged.':
    'Non è stato possibile eliminare l’obiettivo. L’obiettivo e i progetti collegati sono invariati.',
  'Project context could not be loaded. Please try again.':
    'Non è stato possibile caricare il contesto del progetto. Riprova.',
  'This project no longer exists. Choose another project.':
    'Questo progetto non esiste più. Scegline un altro.',
  'The project could not be saved. Keep your draft and try again.':
    'Non è stato possibile salvare il progetto. Conserva la bozza e riprova.',
  'The project could not be updated. Its previous details are unchanged.':
    'Non è stato possibile aggiornare il progetto. I dettagli precedenti sono invariati.',
  'The project status could not be saved. Please try again.':
    'Non è stato possibile salvare lo stato del progetto. Riprova.',
  'The project could not be deleted. The project and its task associations are unchanged.':
    'Non è stato possibile eliminare il progetto. Il progetto e le attività collegate sono invariati.',
  'Goals and projects could not be loaded. Stored records have not been changed.':
    'Non è stato possibile caricare obiettivi e progetti. I dati salvati non sono stati modificati.',
  'Goals, projects and tasks could not be loaded. Stored records have not been changed.':
    'Non è stato possibile caricare obiettivi, progetti e attività. I dati salvati non sono stati modificati.',
  // Rewards
  'This reward no longer exists. Reload Rewards to continue.':
    'Questa ricompensa non esiste più. Ricarica Ricompense per continuare.',
  'Choose an existing source. It may have been deleted.':
    'Scegli un’origine esistente. Potrebbe essere stata eliminata.',
  'A reward relationship is missing. Stored data has not been changed.':
    'Manca un collegamento della ricompensa. I dati salvati non sono stati modificati.',
  'Rewards could not be loaded. Your records have not been changed. Try again.':
    'Non è stato possibile caricare le ricompense. I tuoi dati non sono stati modificati. Riprova.',
  'The reward could not be saved. Keep your draft and try again.':
    'Non è stato possibile salvare la ricompensa. Conserva la bozza e riprova.',
  'The reward could not be updated. Your draft and redemption history were kept.':
    'Non è stato possibile aggiornare la ricompensa. Bozza e storico dei riscatti sono stati conservati.',
  'The reward status could not be saved. History was kept. Try again.':
    'Non è stato possibile salvare lo stato della ricompensa. Lo storico è stato conservato. Riprova.',
  'Archive this reward before permanently removing it.':
    'Archivia questa ricompensa prima di rimuoverla definitivamente.',
  'This reward has redemption history. Keep it archived or reassign its source; its history cannot be deleted here.':
    'Questa ricompensa ha uno storico di riscatti. Tienila archiviata o cambiane l’origine; qui il suo storico non può essere eliminato.',
  'The reward could not be removed. Your records were kept.':
    'Non è stato possibile rimuovere la ricompensa. I tuoi dati sono stati conservati.',
  'This reward changed. Close this confirmation and review its condition again.':
    'Questa ricompensa è cambiata. Chiudi questa conferma e ricontrolla la sua condizione.',
  'The reward period changed. Close this confirmation and check the current week.':
    'Il periodo della ricompensa è cambiato. Chiudi questa conferma e controlla la settimana corrente.',
  'This reward is no longer available. Check its condition and current source data.':
    'Questa ricompensa non è più disponibile. Controlla la sua condizione e i dati dell’origine.',
  'Enjoyment could not be recorded. No redemption was saved. Please try again.':
    'Non è stato possibile registrarla come goduta. Nessun riscatto è stato salvato. Riprova.',
  // Review
  'Reviews are for the current week or an earlier week.':
    'Le revisioni riguardano la settimana corrente o una precedente.',
  'This week’s notes changed in another tab or restore. Keep your draft, then reopen the reflection to review the latest notes before saving.':
    'Le note di questa settimana sono cambiate in un’altra scheda o con un ripristino. Conserva la bozza, poi riapri la riflessione per vedere le note più recenti prima di salvare.',
  'Your reflection could not be saved. Keep your notes and try again.':
    'Non è stato possibile salvare la riflessione. Conserva le note e riprova.',
  'A weekly activity references a missing source.':
    'Un’attività della settimana fa riferimento a un’origine mancante.',
  'This week could not be loaded. Your activity and notes have not been changed. Try again.':
    'Non è stato possibile caricare questa settimana. Attività e note non sono state modificate. Riprova.',
  // Habits
  'This habit no longer exists. Reload the list to continue.':
    'Questa abitudine non esiste più. Ricarica l’elenco per continuare.',
  'The habit could not be saved. Keep your draft and try again.':
    'Non è stato possibile salvare l’abitudine. Conserva la bozza e riprova.',
  'The habit could not be updated. Its previous details and history are unchanged.':
    'Non è stato possibile aggiornare l’abitudine. Dettagli precedenti e storico sono invariati.',
  'The habit could not be updated. Its history is unchanged.':
    'Non è stato possibile aggiornare l’abitudine. Il suo storico è invariato.',
  'The habit could not be deleted. Its details and history were kept.':
    'Non è stato possibile eliminare l’abitudine. Dettagli e storico sono stati conservati.',
  'Future dates cannot be marked completed.':
    'Le date future non possono essere segnate come completate.',
  'Restore this habit before changing its history.':
    'Ripristina questa abitudine prima di modificarne lo storico.',
  'The completion could not be saved. Its previous state is unchanged. Please try again.':
    'Non è stato possibile salvare il completamento. Lo stato precedente è invariato. Riprova.',
  'A completion references a missing habit.':
    'Un completamento fa riferimento a un’abitudine mancante.',
  'Your habits could not be loaded. Stored records have not been changed.':
    'Non è stato possibile caricare le abitudini. I dati salvati non sono stati modificati.',
  // Inbox
  'The capture could not be saved. Keep your text and try again.':
    'Non è stato possibile salvare la nota. Conserva il testo e riprova.',
  'Your Inbox could not be loaded. Stored records have not been changed.':
    'Non è stato possibile caricare l’Inbox. I dati salvati non sono stati modificati.',
  'This Inbox item no longer exists. Reload the list to continue.':
    'Questo elemento dell’Inbox non esiste più. Ricarica l’elenco per continuare.',
  'Processed items cannot be returned to the active Inbox.':
    'Gli elementi elaborati non possono tornare nell’Inbox attiva.',
  'The Inbox item could not be updated. Please try again.':
    'Non è stato possibile aggiornare l’elemento dell’Inbox. Riprova.',
  'The Inbox item could not be deleted. Please try again.':
    'Non è stato possibile eliminare l’elemento dell’Inbox. Riprova.',
  'This item has already been handled. No duplicate task was created.':
    'Questo elemento è già stato gestito. Non è stata creata nessuna attività doppia.',
  'The Inbox item could not be converted. Its original text is still in your Inbox.':
    'Non è stato possibile convertire l’elemento. Il testo originale è ancora nella tua Inbox.',
  // Daily plans
  'A daily priority must reference an existing activity scheduled for that date.':
    'Una priorità del giorno deve riferirsi a un’attività esistente pianificata per quella data.',
  'Your daily plan could not be loaded. Stored records have not been changed.':
    'Non è stato possibile caricare il piano del giorno. I dati salvati non sono stati modificati.',
  'Choose an open task scheduled for this day.':
    'Scegli un’attività aperta pianificata per questo giorno.',
  'This day already has three priorities. Remove one before adding another.':
    'Questo giorno ha già tre priorità. Rimuovine una prima di aggiungerne un’altra.',
  'The daily priority could not be saved. Please try again.':
    'Non è stato possibile salvare la priorità del giorno. Riprova.',
  // Appointments
  'The appointment could not be saved. Keep your draft and try again.':
    'Non è stato possibile salvare l’appuntamento. Conserva la bozza e riprova.',
  'This appointment no longer exists. Reload the list to continue.':
    'Questo appuntamento non esiste più. Ricarica l’elenco per continuare.',
  'The appointment could not be updated. Its previous details are unchanged.':
    'Non è stato possibile aggiornare l’appuntamento. I dettagli precedenti sono invariati.',
  'The appointment could not be deleted. Please try again.':
    'Non è stato possibile eliminare l’appuntamento. Riprova.',
  'Your appointments could not be loaded. Stored records have not been changed.':
    'Non è stato possibile caricare gli appuntamenti. I dati salvati non sono stati modificati.',
  // Backups
  'Backup files must be 20 MiB or smaller. No local data was changed.':
    'I file di backup devono essere al massimo di 20 MiB. Nessun dato locale è stato modificato.',
  'Completions must reference an existing habit and use unique habit/date pairs.':
    'I completamenti devono riferirsi a un’abitudine esistente e usare coppie abitudine/data uniche.',
  'A reward references a missing source.':
    'Una ricompensa fa riferimento a un’origine mancante.',
  'Redemptions need an existing reward and a unique reward/period pair.':
    'I riscatti richiedono una ricompensa esistente e coppie ricompensa/periodo uniche.',
  'Only one reflection is allowed for each Monday-based week.':
    'È consentita una sola riflessione per ogni settimana (da lunedì).',
  'A project references a missing goal.':
    'Un progetto fa riferimento a un obiettivo mancante.',
  'A task references a missing project.':
    'Un’attività fa riferimento a un progetto mancante.',
  'Daily priorities must reference existing tasks scheduled for the matching date.':
    'Le priorità del giorno devono riferirsi ad attività esistenti pianificate per la stessa data.',
  'Completions cannot be in the future':
    'I completamenti non possono essere nel futuro',
  'Unsupported structure': 'Struttura non supportata',
  'This file is not valid JSON. Choose an Orbit backup file. No local data was changed.':
    'Questo file non è un JSON valido. Scegli un file di backup di Orbit. Nessun dato locale è stato modificato.',
  'The backup could not be prepared. Your local data is unchanged.':
    'Non è stato possibile preparare il backup. I tuoi dati locali sono invariati.',
  'This backup exceeds the current 20 MiB limit. Your local data is unchanged.':
    'Questo backup supera il limite attuale di 20 MiB. I tuoi dati locali sono invariati.',
  'Restore failed. Your previous local data was kept. Please try again.':
    'Ripristino non riuscito. I dati locali precedenti sono stati conservati. Riprova.',
};

const PATTERNS: ReadonlyArray<[RegExp, (match: RegExpExecArray) => string]> = [
  [
    /^Duplicate identifiers in (.+)\.$/,
    (match) => `Identificatori duplicati in ${match[1] ?? ''}.`,
  ],
  [
    /^Invalid Orbit backup(?: at (\S+))?: (.+)\. No local data was changed\.$/,
    (match) =>
      `Backup di Orbit non valido${match[1] ? ` in ${match[1]}` : ''}: ${translateMessage(match[2] ?? '').replace(/\.$/, '')}. Nessun dato locale è stato modificato.`,
  ],
  [
    /^“(.+)” depends on this item\. In Rewards, reassign its condition or remove it if it has no redemption history\. Archived rewards also keep their references\. You can keep this source archived instead\.$/,
    (match) =>
      `“${match[1] ?? ''}” dipende da questo elemento. In Ricompense, cambia la sua condizione o rimuovila se non ha uno storico di riscatti. Anche le ricompense archiviate mantengono i riferimenti. In alternativa puoi tenere archiviato questo elemento.`,
  ],
];

/** Returns the message in the active language when a translation is known. */
export function translateMessage(message: string): string {
  if (activeLanguage() === 'en') return message;
  const known = IT[message];
  if (known) return known;
  for (const [pattern, translate] of PATTERNS) {
    const match = pattern.exec(message);
    if (match) return translate(match);
  }
  return message;
}
