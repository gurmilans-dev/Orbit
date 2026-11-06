import { defineMessages } from '../../i18n/active';

export const settingsMessages = defineMessages(
  {
    title: 'Settings',
    description: 'Make Orbit feel at home on your device.',
    eyebrow: 'Your space',
    appearance: 'Appearance',
    appearanceIntro: 'Choose a theme, or follow your device.',
    colorTheme: 'Color theme',
    themes: {
      light: { label: 'Light', description: 'Light surfaces' },
      dark: { label: 'Dark', description: 'Dark surfaces' },
      system: { label: 'System', description: 'Matches your device' },
    },
    appearanceSaved: 'Appearance saved on this device.',
    appearanceUnsaved:
      'Appearance changed for this visit. Your browser prevented saving the preference.',
    language: 'Language',
    languageIntro: 'Choose the language for Orbit’s interface.',
    interfaceLanguage: 'Interface language',
    systemLanguage: 'System',
    systemLanguageDescription: (current: string) =>
      `Follows your device · now ${current}`,
    englishDescription: 'Interface in English',
    italianDescription: 'Interfaccia in italiano',
    languageSaved: 'Language saved on this device.',
    languageUnsaved:
      'Language changed for this visit. Your browser prevented saving the preference.',
    contentNote: 'Your own titles and notes stay exactly as you wrote them.',
    localData: 'Local data',
    localDataIntro: 'Stored in this browser, on this device.',
    storage: 'Storage',
    available: 'Available',
    opening: 'Opening…',
    unavailable: 'Unavailable',
    cloudSync: 'Cloud sync',
    notConnected: 'Not connected',
    storageExplanation:
      'Browser settings, private browsing restrictions or storage eviction can remove local data. Export backups regularly and keep them somewhere safe.',
    backup: {
      heading: 'Backup & restore',
      intro: 'Keep your own copy of Orbit’s data.',
      explanation:
        'Export all tasks, goals, projects, Inbox items, daily priorities, habits and their completion history, calendar events, rewards, redemption history and weekly reflections as JSON. A backup contains personal information; store it privately.',
      export: 'Export backup',
      restoreLabel: 'Restore from a backup',
      restoreHelp:
        'Choose an Orbit JSON backup, up to 20 MiB. You’ll review it before replacing any data.',
      preparing: 'Preparing backup data…',
      prepared:
        'Backup prepared. Keep the downloaded JSON file somewhere safe.',
      confirmTitle: 'Replace local data?',
      confirmDescription:
        'Restoring replaces all local Orbit data in this browser. Export a current backup first if you want to keep it. Backups without habits also clear current habits and their history. Backups without calendar events also clear current calendar events. Older backups without rewards, redemptions or weekly reflections clear those collections too. This cannot be undone here.',
      confirm: 'Replace local data',
      restored: 'Backup restored. Local data was replaced.',
      exported: 'Exported',
      collections: {
        tasks: 'Tasks',
        goals: 'Goals',
        projects: 'Projects',
        inboxItems: 'Inbox items',
        dailyPlans: 'Daily plans',
        habits: 'Habits',
        habitCompletions: 'Habit completions',
        calendarEvents: 'Calendar events',
        rewards: 'Rewards',
        rewardRedemptions: 'Reward redemptions',
        weeklyReviews: 'Weekly reviews',
      },
    },
  },
  {
    title: 'Impostazioni',
    description: 'Fai sentire Orbit a casa sul tuo dispositivo.',
    eyebrow: 'Il tuo spazio',
    appearance: 'Aspetto',
    appearanceIntro: 'Scegli un tema o segui il dispositivo.',
    colorTheme: 'Tema dei colori',
    themes: {
      light: { label: 'Chiaro', description: 'Superfici chiare' },
      dark: { label: 'Scuro', description: 'Superfici scure' },
      system: { label: 'Sistema', description: 'Come il tuo dispositivo' },
    },
    appearanceSaved: 'Aspetto salvato su questo dispositivo.',
    appearanceUnsaved:
      'Aspetto cambiato per questa visita. Il browser non ha permesso di salvare la preferenza.',
    language: 'Lingua',
    languageIntro: 'Scegli la lingua dell’interfaccia di Orbit.',
    interfaceLanguage: 'Lingua dell’interfaccia',
    systemLanguage: 'Sistema',
    systemLanguageDescription: (current: string) =>
      `Segue il dispositivo · ora ${current}`,
    englishDescription: 'Interface in English',
    italianDescription: 'Interfaccia in italiano',
    languageSaved: 'Lingua salvata su questo dispositivo.',
    languageUnsaved:
      'Lingua cambiata per questa visita. Il browser non ha permesso di salvare la preferenza.',
    contentNote:
      'I titoli e le note che scrivi restano esattamente come li hai scritti.',
    localData: 'Dati locali',
    localDataIntro: 'Salvati in questo browser, su questo dispositivo.',
    storage: 'Archivio',
    available: 'Disponibile',
    opening: 'Apertura…',
    unavailable: 'Non disponibile',
    cloudSync: 'Sincronizzazione cloud',
    notConnected: 'Non collegata',
    storageExplanation:
      'Le impostazioni del browser, le limitazioni della navigazione privata o la pulizia automatica dello spazio possono rimuovere i dati locali. Esporta regolarmente un backup e conservalo in un posto sicuro.',
    backup: {
      heading: 'Backup e ripristino',
      intro: 'Tieni una tua copia dei dati di Orbit.',
      explanation:
        'Esporta in JSON tutte le attività, gli obiettivi, i progetti, gli elementi dell’Inbox, le priorità del giorno, le abitudini con il loro storico, gli appuntamenti, le ricompense con i riscatti e le riflessioni settimanali. Un backup contiene informazioni personali: conservalo in privato.',
      export: 'Esporta backup',
      restoreLabel: 'Ripristina da un backup',
      restoreHelp:
        'Scegli un backup JSON di Orbit, fino a 20 MiB. Potrai controllarlo prima che sostituisca qualsiasi dato.',
      preparing: 'Preparazione dei dati di backup…',
      prepared:
        'Backup pronto. Conserva il file JSON scaricato in un posto sicuro.',
      confirmTitle: 'Sostituire i dati locali?',
      confirmDescription:
        'Il ripristino sostituisce tutti i dati locali di Orbit in questo browser. Se vuoi conservarli, esporta prima un backup aggiornato. I backup senza abitudini cancellano anche le abitudini attuali e il loro storico. I backup senza appuntamenti cancellano anche gli appuntamenti attuali. I backup meno recenti senza ricompense, riscatti o riflessioni settimanali cancellano anche quei dati. Qui l’operazione non si può annullare.',
      confirm: 'Sostituisci i dati locali',
      restored: 'Backup ripristinato. I dati locali sono stati sostituiti.',
      exported: 'Esportato il',
      collections: {
        tasks: 'Attività',
        goals: 'Obiettivi',
        projects: 'Progetti',
        inboxItems: 'Elementi dell’Inbox',
        dailyPlans: 'Piani del giorno',
        habits: 'Abitudini',
        habitCompletions: 'Completamenti delle abitudini',
        calendarEvents: 'Appuntamenti',
        rewards: 'Ricompense',
        rewardRedemptions: 'Riscatti delle ricompense',
        weeklyReviews: 'Revisioni settimanali',
      },
    },
  },
);
