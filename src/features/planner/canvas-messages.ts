import { defineMessages } from '../../i18n/active';

export const canvasMessages = defineMessages(
  {
    calendar: 'Calendar',
    agenda: 'Agenda',
    view: 'Planner view',
    schedule: 'Weekly calendar',
    selected: 'Day by day',
    open: 'Open day',
    tasks: 'Tasks',
    empty: 'Open space',
    edit: (title: string, time: string) =>
      `View appointment: ${title}, ${time}`,
  },
  {
    calendar: 'Calendario',
    agenda: 'Elenco',
    view: 'Vista agenda',
    schedule: 'Calendario settimanale',
    selected: 'Giorno per giorno',
    open: 'Apri giorno',
    tasks: 'Attività',
    empty: 'Spazio libero',
    edit: (title: string, time: string) =>
      `Vedi appuntamento: ${title}, ${time}`,
  },
);
