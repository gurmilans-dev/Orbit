import {
  CalendarDays,
  Flag,
  Gift,
  History,
  Inbox,
  Layers,
  Repeat2,
  Sunrise,
} from 'lucide-react';
import { defineMessages } from '../i18n/active';

/**
 * Destinations are grouped into three “orbits” by how often they are visited:
 * the Day (every few hours), the Week (a few times a week) and the Horizon
 * (when steering longer-term direction). Order inside a group is stable.
 */
export const navigationGroups = ['day', 'week', 'horizon'] as const;
export type NavigationGroup = (typeof navigationGroups)[number];

export type DestinationId =
  | 'today'
  | 'inbox'
  | 'planner'
  | 'habits'
  | 'review'
  | 'goals'
  | 'projects'
  | 'rewards';

interface DestinationText {
  title: string;
}

export const navigationMessages = defineMessages<{
  groups: Record<NavigationGroup, string>;
  destinations: Record<DestinationId, DestinationText>;
}>(
  {
    groups: {
      day: 'Day',
      week: 'Week',
      horizon: 'Horizon',
    },
    destinations: {
      today: {
        title: 'Today',
      },
      inbox: {
        title: 'Inbox',
      },
      planner: {
        title: 'Planner',
      },
      habits: {
        title: 'Habits',
      },
      review: {
        title: 'Review',
      },
      goals: {
        title: 'Goals',
      },
      projects: {
        title: 'Projects',
      },
      rewards: {
        title: 'Rewards',
      },
    },
  },
  {
    groups: {
      day: 'Giorno',
      week: 'Settimana',
      horizon: 'Orizzonte',
    },
    destinations: {
      today: {
        title: 'Oggi',
      },
      inbox: {
        title: 'Inbox',
      },
      planner: {
        title: 'Agenda',
      },
      habits: {
        title: 'Abitudini',
      },
      review: {
        title: 'Revisione',
      },
      goals: {
        title: 'Obiettivi',
      },
      projects: {
        title: 'Progetti',
      },
      rewards: {
        title: 'Ricompense',
      },
    },
  },
);

export const destinations: {
  id: DestinationId;
  path: string;
  icon: typeof Sunrise;
  group: NavigationGroup;
}[] = [
  {
    path: '/today',
    id: 'today',
    icon: Sunrise,
    group: 'day',
  },
  {
    path: '/inbox',
    id: 'inbox',
    icon: Inbox,
    group: 'day',
  },
  {
    path: '/planner',
    id: 'planner',
    icon: CalendarDays,
    group: 'week',
  },
  {
    path: '/habits',
    id: 'habits',
    icon: Repeat2,
    group: 'week',
  },
  {
    path: '/review',
    id: 'review',
    icon: History,
    group: 'week',
  },
  {
    path: '/goals',
    id: 'goals',
    icon: Flag,
    group: 'horizon',
  },
  {
    path: '/projects',
    id: 'projects',
    icon: Layers,
    group: 'horizon',
  },
  {
    path: '/rewards',
    id: 'rewards',
    icon: Gift,
    group: 'horizon',
  },
];
