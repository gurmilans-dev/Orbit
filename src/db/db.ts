import Dexie, { type Table } from 'dexie';
import { installOutbox } from './outbox';
import type {
  LocalConflict,
  OutboxEntry,
  ServerVersion,
  SyncMeta,
} from './sync-metadata';
import type {
  DailyPlan,
  CalendarEvent,
  Goal,
  Habit,
  HabitCompletion,
  InboxItem,
  Project,
  Task,
  Reward,
  RewardRedemption,
  WeeklyReview,
} from '../types/domain';

export const DATABASE_NAME = 'orbit';
export const DATABASE_VERSION = 9;
export const DATABASE_STORES = {
  goals: 'id, status, targetDate',
  projects: 'id, goalId, status',
  tasks: 'id, projectId, scheduledDate, dueDate, priority, status',
  inboxItems: 'id, status, createdAt',
};

function versionedFactory(factory: IDBFactory): IDBFactory {
  return {
    open(name, version) {
      // Dexie otherwise retries VersionError without a version and can open a newer schema.
      if (version === undefined)
        throw new DOMException(
          'Open this data with the newer Orbit version',
          'VersionError',
        );
      return factory.open(name, version);
    },
    deleteDatabase: (name) => factory.deleteDatabase(name),
    cmp: (a, b) => factory.cmp(a, b),
    databases: () => factory.databases(),
  };
}

export class OrbitDatabase extends Dexie {
  declare syncOutbox: Table<OutboxEntry, number>;
  declare syncVersions: Table<ServerVersion, string>;
  declare syncMeta: Table<SyncMeta, string>;
  declare syncConflicts: Table<LocalConflict, string>;
  declare goals: Table<Goal, string>;
  declare projects: Table<Project, string>;
  declare tasks: Table<Task, string>;
  declare inboxItems: Table<InboxItem, string>;
  declare dailyPlans: Table<DailyPlan, string>;
  declare habits: Table<Habit, string>;
  declare habitCompletions: Table<HabitCompletion, string>;
  declare calendarEvents: Table<CalendarEvent, string>;
  declare rewards: Table<Reward, string>;
  declare rewardRedemptions: Table<RewardRedemption, string>;
  declare weeklyReviews: Table<WeeklyReview, string>;

  constructor(
    name = DATABASE_NAME,
    readonly accountId?: string,
  ) {
    const factory = Dexie.dependencies.indexedDB;
    super(name, factory ? { indexedDB: versionedFactory(factory) } : {});
    // Initial schema. Append future versions; never edit a released version or reset storage.
    this.version(1).stores(DATABASE_STORES);
    // Additive upgrade: existing v1 stores and records are left intact.
    this.version(2).stores({ dailyPlans: 'date, *taskIds' });
    this.version(3).stores({
      habits: 'id, status',
      habitCompletions: 'id, habitId, &[habitId+date]',
    });
    this.version(4).stores({ calendarEvents: 'id, endsAt' });
    this.version(5).stores({
      rewards: 'id, status, condition.sourceId',
      rewardRedemptions: 'id, rewardId, &[rewardId+period], redeemedAt',
      weeklyReviews: 'id, &weekStartDate',
      tasks:
        'id, projectId, scheduledDate, dueDate, priority, status, completedAt',
      habitCompletions: 'id, habitId, &[habitId+date], date',
    });
    this.version(6).stores({
      syncOutbox: '++sequence, &group.operationId, conflictId',
      syncVersions: 'address',
      syncMeta: 'key',
      syncConflicts: 'id',
    });
    // Compatibility boundary for task favourites; preserve every record and sync queue.
    this.version(7).stores({});
    // Appointment extras compatibility boundary; existing domain records and queues are untouched.
    this.version(8).stores({});
    // Older writers cannot preserve appointment locations.
    this.version(9).stores({});
    if (accountId) installOutbox(this);
  }
}

export const db = new OrbitDatabase();
