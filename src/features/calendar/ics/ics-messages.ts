import { defineMessages } from '../../../i18n/active';

export const icsMessages = defineMessages(
  {
    open: 'Import .ics',
    title: 'Import appointments',
    help: 'Choose an invitation saved from your email. Review the preview and select what to add. The file is read on this device.',
    privacySummary: 'Privacy and import behavior',
    file: 'Calendar file (.ics)',
    limits: 'One .ics file, up to 1 MiB and 500 appointments.',
    reading: 'Reading the calendar file…',
    preview: 'Preview',
    privacy:
      'Only confirmed appointments are saved and follow the existing account synchronization. Attachments are not opened and links are not visited. File reminders are not enabled. Importing does not accept or reply to an invitation, and creates a separate copy that will not track later changes from the organizer.',
    zone: (zone: string) =>
      `Times shown in ${zone}. Times without a timezone use the calendar timezone, or ${zone} if none is supplied.`,
    location: 'Location',
    untitled: 'Untitled appointment',
    loading: 'Checking existing appointments…',
    readError:
      'Existing appointments could not be checked. Nothing has been imported. Try again.',
    saveError:
      'Nothing was imported. Your selection has been kept. Check available storage and try again.',
    fileError:
      'The file could not be read as UTF-8. Choose a valid .ics file and try again.',
    retry: 'Try again',
    cancel: 'Cancel',
    selectAll: 'Select all available appointments',
    clear: 'Clear selection',
    details: 'Notes, links and contacts',
    existing:
      'Already imported or a possible duplicate. The saved appointment will not be overwritten.',
    summary: (available: number, duplicates: number, unsupported: number) =>
      `${available} available · ${duplicates} already present or repeated · ${unsupported} unsupported`,
    import: (count: number) => `Import selected (${count})`,
    importing: 'Importing…',
    done: (imported: number, skipped: number) =>
      `${imported} appointments imported.${skipped ? ` ${skipped} duplicates skipped after the final check.` : ''}`,
    more: 'Show more appointments',
    issues: {
      invalid:
        'Invalid calendar or appointment data. No guessed or truncated values will be saved.',
      tooLarge:
        'This file is too large. Choose a file up to 1 MiB with lines shorter than 64,000 characters.',
      tooMany:
        'This file contains more than 500 appointments. Export a smaller calendar interval.',
      empty: 'This file contains no appointments.',
      recurring:
        'Recurring series and their exceptions are not supported. No partial series will be imported.',
      allDay:
        'All-day events are not supported by the current appointment model.',
      cancelled: 'Cancellation notice: nothing will be created or deleted.',
      method:
        'This is a reply or scheduling message, not an appointment to import.',
      timeZone:
        'The timezone cannot be resolved safely. Export the invitation with its timezone definition.',
      time: 'Invalid date, time or interval, or a local time that does not exist during a clock change.',
      missingEnd:
        'The invitation has no positive end time or duration. Orbit will not invent one.',
      repeatedUid:
        'This file contains several versions of the same invitation. Import a file with one current version.',
    },
    warnings: {
      floating:
        'No timezone on this time: check the interpreted date and time above.',
      convertedZone:
        'The file’s custom timezone was converted to the viewing timezone, preserving the instant.',
      ambiguous:
        'This time occurs twice during a clock change. The first occurrence is used, as specified by iCalendar.',
      locationInNotes:
        'The location is ambiguous or too long. Its original text is included in the notes.',
      extras:
        'Some invalid links or contacts were omitted, or the limit of ten resources/contacts was reached.',
    },
  },
  {
    open: 'Importa .ics',
    title: 'Importa appuntamenti',
    help: 'Scegli un invito salvato dalla tua email. Controlla l’anteprima e seleziona cosa aggiungere. Il file viene letto su questo dispositivo.',
    privacySummary: 'Privacy e dettagli dell’importazione',
    file: 'File calendario (.ics)',
    limits: 'Un file .ics, fino a 1 MiB e 500 appuntamenti.',
    reading: 'Lettura del file calendario…',
    preview: 'Anteprima',
    privacy:
      'Solo gli appuntamenti confermati vengono salvati e seguono la sincronizzazione dell’account esistente. Gli allegati non vengono aperti e i link non vengono visitati. I promemoria del file non vengono attivati. L’importazione non accetta l’invito e non invia risposte: crea una copia separata che non segue le modifiche successive dell’organizzatore.',
    zone: (zone: string) =>
      `Orari mostrati in ${zone}. Gli orari senza fuso usano quello del calendario oppure ${zone}, se non è indicato.`,
    location: 'Luogo',
    untitled: 'Appuntamento senza titolo',
    loading: 'Controllo degli appuntamenti esistenti…',
    readError:
      'Impossibile controllare gli appuntamenti esistenti. Non è stato importato nulla. Riprova.',
    saveError:
      'Non è stato importato nulla. La selezione è stata conservata. Controlla lo spazio disponibile e riprova.',
    fileError:
      'Impossibile leggere il file come UTF-8. Scegli un file .ics valido e riprova.',
    retry: 'Riprova',
    cancel: 'Annulla',
    selectAll: 'Seleziona tutti gli appuntamenti disponibili',
    clear: 'Deseleziona tutti',
    details: 'Note, link e contatti',
    existing:
      'Già importato o possibile duplicato. L’appuntamento salvato non verrà sovrascritto.',
    summary: (available: number, duplicates: number, unsupported: number) =>
      `${available} disponibili · ${duplicates} già presenti o ripetuti · ${unsupported} non supportati`,
    import: (count: number) => `Importa selezionati (${count})`,
    importing: 'Importazione…',
    done: (imported: number, skipped: number) =>
      `${imported} appuntamenti importati.${skipped ? ` ${skipped} duplicati esclusi dopo il controllo finale.` : ''}`,
    more: 'Mostra altri appuntamenti',
    issues: {
      invalid:
        'Dati del calendario o dell’appuntamento non validi. Nessun valore verrà inventato o troncato.',
      tooLarge:
        'Il file è troppo grande. Scegli un file fino a 1 MiB con righe inferiori a 64.000 caratteri.',
      tooMany:
        'Il file contiene più di 500 appuntamenti. Esporta un intervallo più breve.',
      empty: 'Il file non contiene appuntamenti.',
      recurring:
        'Le serie ricorrenti e le loro eccezioni non sono supportate. Non verranno importate serie parziali.',
      allDay:
        'Gli eventi di un’intera giornata non sono supportati dal modello attuale degli appuntamenti.',
      cancelled: 'Avviso di annullamento: non verrà creato o eliminato nulla.',
      method:
        'Questa è una risposta o un messaggio di pianificazione, non un appuntamento da importare.',
      timeZone:
        'Impossibile risolvere il fuso orario in modo sicuro. Esporta l’invito con la definizione del fuso.',
      time: 'Data, orario o intervallo non validi, oppure orario locale inesistente durante il cambio dell’ora.',
      missingEnd:
        'L’invito non ha un orario di fine o una durata positiva. Orbit non ne inventerà uno.',
      repeatedUid:
        'Il file contiene più versioni dello stesso invito. Importa un file con una sola versione aggiornata.',
    },
    warnings: {
      floating:
        'Questo orario non specifica il fuso: controlla la data e l’ora interpretate sopra.',
      convertedZone:
        'Il fuso personalizzato del file è stato convertito nel fuso di visualizzazione, conservando l’istante.',
      ambiguous:
        'Questo orario si ripete durante il cambio dell’ora. Viene usata la prima occorrenza, come previsto da iCalendar.',
      locationInNotes:
        'Il luogo è ambiguo o troppo lungo. Il testo originale è incluso nelle note.',
      extras:
        'Alcuni link o contatti non validi sono stati esclusi, oppure è stato raggiunto il limite di dieci risorse/contatti.',
    },
  },
);
