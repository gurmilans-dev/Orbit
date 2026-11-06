import { defineMessages } from '../../i18n/active';
import type { RewardCondition } from '../../types/domain';

type ConditionKind = RewardCondition['kind'];
type View = 'active' | 'available' | 'redeemed' | 'archived';

export const rewardMessages = defineMessages(
  {
    title: 'Rewards',
    description: 'Personal incentives, only when they feel right for you.',
    opening: 'Opening your rewards…',
    reconnect: 'Reconnect local storage to view rewards.',
    create: 'Create reward',
    edit: 'Edit reward',
    view: 'Rewards view',
    views: {
      active: 'Active',
      available: 'Available',
      redeemed: 'Redeemed',
      archived: 'Archived',
    } satisfies Record<View, string>,
    weekNote: (date: string) =>
      `Weekly eligibility uses the current week starting ${date}. Past enjoyment stays recorded even if source data changes.`,
    loading: 'Loading rewards…',
    tryLoadingAgain: 'Try loading again',
    enjoyedAt: (date: string) => `Enjoyed · ${date}`,
    oneTime: 'One-time reward',
    weekOf: (date: string) => `Week of ${date}`,
    savedAtRedemption:
      'Saved at redemption. Later edits or corrections do not remove this history.',
    noneEnjoyed:
      'No rewards enjoyed yet. Available rewards wait for your decision.',
    emptyArchived: 'No archived rewards.',
    emptyAvailable:
      'No rewards available right now. Their conditions use your current records.',
    emptyActive:
      'No active rewards. Add a personal incentive if you want one; Orbit works just as well without rewards.',
    saved: 'Reward saved. Previous redemptions were kept.',
    created: 'Reward created.',
    unavailableSource: 'Unavailable source',
    viewSource: {
      habit_weekly: 'View habits',
      goal_achieved: 'View goal',
      project_completed: 'View project',
    } satisfies Record<ConditionKind, string>,
    markEnjoyed: 'Mark as enjoyed',
    restored: 'Reward restored.',
    archived: 'Reward archived. History was kept.',
    restore: 'Restore reward',
    archive: 'Archive',
    removePermanently: 'Remove reward permanently',
    historyKept:
      'Redemption history is kept. To delete its source, edit this reward and reassign the condition first.',
    redeemTitle: 'Record reward as enjoyed?',
    removeTitle: 'Remove reward permanently?',
    redeemDescription: (title: string, once: boolean) =>
      `Record “${title}” as enjoyed ${once ? 'once for this reward definition' : 'for this week'}? Orbit only records your decision; it does not purchase, book or deliver anything. This saved history remains even if the condition changes later.`,
    removeDescription: (title: string) =>
      `Remove “${title}”? It has no redemption history. Its source and other records stay intact. This cannot be undone.`,
    removeConfirm: 'Remove reward',
    recorded: 'Reward recorded as enjoyed.',
    removed: 'Unused reward removed. Its source was kept.',
    // Rules
    habitCondition: (target: number, title: string) =>
      `Record ${target} distinct ${target === 1 ? 'day' : 'days'} of “${title}” in a Monday–Sunday week.`,
    goalCondition: (title: string) => `Achieve the goal “${title}”.`,
    projectCondition: (title: string) => `Complete the project “${title}”.`,
    enjoyedForPeriod: 'Enjoyed for this period',
    rewardArchived: 'Reward archived',
    sourceUnavailable: 'Source unavailable',
    sourceArchived: 'Source archived · restore it to make this available',
    available: 'Available',
    daysRecorded: (count: number, target: number) =>
      `${count} of ${target} days recorded this week`,
    waitingGoal: 'Waiting for your goal to be marked achieved',
    waitingProject: 'Waiting for your project to be marked completed',
    // Editor
    conditionType: 'Condition type',
    conditionKinds: {
      habit_weekly: 'Habit weekly milestone',
      goal_achieved: 'Goal achieved',
      project_completed: 'Project completed',
    } satisfies Record<ConditionKind, string>,
    sourceField: {
      habit_weekly: 'Habit',
      goal_achieved: 'Goal',
      project_completed: 'Project',
    } satisfies Record<ConditionKind, string>,
    chooseItem: 'Choose an existing item',
    habitActive: 'Active',
    habitArchived: 'Archived',
    archivedSourcesHelp:
      'Archived sources keep history but cannot make a reward available.',
    noSourcesHelp:
      'Create a source in Habits, Goals or Projects first. Rewards are optional.',
    daysPerWeek: 'Days per week',
    days: (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`,
    editorHelp:
      'Weekly rewards can be enjoyed once in the current Monday–Sunday week. Goal and project rewards can be enjoyed once per reward definition. Editing never resets claims or rewrites their saved conditions. Changing condition type uses that type’s period; previous claims stay in Redeemed.',
  },
  {
    title: 'Ricompense',
    description: 'Incentivi personali, solo quando ti sembrano giusti.',
    opening: 'Apertura delle ricompense…',
    reconnect: 'Riconnetti l’archivio locale per vedere le ricompense.',
    create: 'Crea ricompensa',
    edit: 'Modifica ricompensa',
    view: 'Vista delle ricompense',
    views: {
      active: 'Attive',
      available: 'Disponibili',
      redeemed: 'Riscattate',
      archived: 'Archiviate',
    },
    weekNote: (date: string) =>
      `La disponibilità settimanale usa la settimana corrente, iniziata il ${date}. Quanto già goduto resta registrato anche se i dati di origine cambiano.`,
    loading: 'Caricamento delle ricompense…',
    tryLoadingAgain: 'Riprova a caricare',
    enjoyedAt: (date: string) => `Goduta · ${date}`,
    oneTime: 'Ricompensa unica',
    weekOf: (date: string) => `Settimana del ${date}`,
    savedAtRedemption:
      'Salvata al momento del riscatto. Modifiche o correzioni successive non cancellano questo storico.',
    noneEnjoyed:
      'Ancora nessuna ricompensa goduta. Quelle disponibili aspettano una tua decisione.',
    emptyArchived: 'Nessuna ricompensa archiviata.',
    emptyAvailable:
      'Nessuna ricompensa disponibile ora. Le condizioni usano i tuoi dati attuali.',
    emptyActive:
      'Nessuna ricompensa attiva. Aggiungi un incentivo personale se ti va; Orbit funziona benissimo anche senza.',
    saved: 'Ricompensa salvata. I riscatti precedenti sono stati conservati.',
    created: 'Ricompensa creata.',
    unavailableSource: 'Origine non disponibile',
    viewSource: {
      habit_weekly: 'Vedi abitudini',
      goal_achieved: 'Vedi obiettivo',
      project_completed: 'Vedi progetto',
    },
    markEnjoyed: 'Segna come goduta',
    restored: 'Ricompensa ripristinata.',
    archived: 'Ricompensa archiviata. Lo storico è stato conservato.',
    restore: 'Ripristina ricompensa',
    archive: 'Archivia',
    removePermanently: 'Rimuovi ricompensa definitivamente',
    historyKept:
      'Lo storico dei riscatti viene conservato. Per eliminarne l’origine, modifica prima la ricompensa e cambia la condizione.',
    redeemTitle: 'Registrare la ricompensa come goduta?',
    removeTitle: 'Rimuovere definitivamente la ricompensa?',
    redeemDescription: (title: string, once: boolean) =>
      `Registrare “${title}” come goduta ${once ? 'una volta per questa ricompensa' : 'per questa settimana'}? Orbit registra solo la tua decisione: non acquista, prenota né consegna nulla. Questo storico resta anche se la condizione cambia in futuro.`,
    removeDescription: (title: string) =>
      `Rimuovere “${title}”? Non ha uno storico di riscatti. La sua origine e gli altri dati restano intatti. L’operazione non si può annullare.`,
    removeConfirm: 'Rimuovi ricompensa',
    recorded: 'Ricompensa registrata come goduta.',
    removed: 'Ricompensa non usata rimossa. La sua origine è stata conservata.',
    habitCondition: (target: number, title: string) =>
      `Registra ${target} ${target === 1 ? 'giorno distinto' : 'giorni distinti'} di “${title}” in una settimana da lunedì a domenica.`,
    goalCondition: (title: string) => `Raggiungi l’obiettivo “${title}”.`,
    projectCondition: (title: string) => `Completa il progetto “${title}”.`,
    enjoyedForPeriod: 'Goduta per questo periodo',
    rewardArchived: 'Ricompensa archiviata',
    sourceUnavailable: 'Origine non disponibile',
    sourceArchived:
      'Origine archiviata · ripristinala per renderla disponibile',
    available: 'Disponibile',
    daysRecorded: (count: number, target: number) =>
      `${count} di ${target} giorni registrati questa settimana`,
    waitingGoal: 'In attesa che l’obiettivo sia segnato come raggiunto',
    waitingProject: 'In attesa che il progetto sia segnato come completato',
    conditionType: 'Tipo di condizione',
    conditionKinds: {
      habit_weekly: 'Traguardo settimanale di un’abitudine',
      goal_achieved: 'Obiettivo raggiunto',
      project_completed: 'Progetto completato',
    },
    sourceField: {
      habit_weekly: 'Abitudine',
      goal_achieved: 'Obiettivo',
      project_completed: 'Progetto',
    },
    chooseItem: 'Scegli un elemento esistente',
    habitActive: 'Attiva',
    habitArchived: 'Archiviata',
    archivedSourcesHelp:
      'Le origini archiviate mantengono lo storico ma non possono rendere disponibile una ricompensa.',
    noSourcesHelp:
      'Crea prima un’origine in Abitudini, Obiettivi o Progetti. Le ricompense sono facoltative.',
    daysPerWeek: 'Giorni a settimana',
    days: (count: number) => `${count} ${count === 1 ? 'giorno' : 'giorni'}`,
    editorHelp:
      'Le ricompense settimanali si possono godere una volta nella settimana corrente, da lunedì a domenica. Quelle legate a obiettivi e progetti una volta per ricompensa. Modificarle non azzera mai i riscatti né riscrive le condizioni salvate. Cambiando il tipo di condizione si usa il periodo di quel tipo; i riscatti precedenti restano in Riscattate.',
  },
);
