/**
 * Local database (Dexie / IndexedDB).
 *
 * Everything lives in the browser — there is no backend and no network dependency, so
 * the app deploys as static files and the user's data never leaves their machine.
 */

import Dexie, { type EntityTable } from 'dexie';
import type { CampaignEvent, PredictionSnapshot, ReleaseRecord } from '../domain/types.ts';

/** Key/value store for app-level settings (seed version, chosen weights, …). */
export interface AppSetting {
  key: string;
  value: unknown;
}

export class CampaignTrackerDb extends Dexie {
  events!: EntityTable<CampaignEvent, 'id'>;
  releases!: EntityTable<ReleaseRecord, 'game'>;
  snapshots!: EntityTable<PredictionSnapshot, 'id'>;
  settings!: EntityTable<AppSetting, 'key'>;

  constructor(name = 'gta-vi-campaign-tracker') {
    super(name);
    this.version(1).stores({
      events: 'id, game, eventType, announcementDate, daysBeforeRelease, verificationStatus',
      releases: 'game',
      snapshots: 'id, createdAt, modelId, targetEventType, supersedesId',
      settings: 'key',
    });
  }
}

export const db = new CampaignTrackerDb();
