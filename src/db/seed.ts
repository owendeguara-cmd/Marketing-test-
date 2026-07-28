/**
 * Seeding.
 *
 * Idempotent by construction: seed rows carry stable hand-written ids, so re-running
 * `seedDatabase` replaces them rather than duplicating. User-created events are never
 * touched. Derived fields are computed here from the whole event set, so the data files
 * never have to state them and therefore can never contradict them.
 */

import type { CampaignTrackerDb } from './db.ts';
import { db as defaultDb } from './db.ts';
import { campaignEventSchema, releaseRecordSchema } from '../domain/schema.ts';
import { recomputeDaysBeforeRelease, recomputeDelayInvalidation } from '../domain/derive.ts';
import type { CampaignEvent } from '../domain/types.ts';
import type { SeedEvent } from '../data/types.ts';
import { GTA_IV_EVENTS } from '../data/events.gta4.ts';
import { GTA_V_EVENTS } from '../data/events.gta5.ts';
import { RDR_EVENTS } from '../data/events.rdr.ts';
import { RDR2_EVENTS } from '../data/events.rdr2.ts';
import { GTA_VI_EVENTS } from '../data/events.gta6.ts';
import { RELEASES } from '../data/releases.ts';

export const SEED_EVENTS: SeedEvent[] = [
  ...GTA_IV_EVENTS,
  ...GTA_V_EVENTS,
  ...RDR_EVENTS,
  ...RDR2_EVENTS,
  ...GTA_VI_EVENTS,
];

/** Bumped whenever the seed data changes, so existing databases pick up corrections. */
export const SEED_VERSION = 1;

const SEED_VERSION_KEY = 'seedVersion';

/**
 * Materialises the hand-authored seed into full `CampaignEvent` rows, computing derived
 * fields across the complete set and validating every row. Exported so tests can check
 * the seed without touching IndexedDB.
 */
export function buildSeedEvents(seeds: readonly SeedEvent[] = SEED_EVENTS): CampaignEvent[] {
  const timestamp = new Date(0).toISOString();
  const partial = seeds.map((seed) => ({
    ...seed,
    daysBeforeRelease: recomputeDaysBeforeRelease(seed),
    laterInvalidatedByDelay: false,
    isSeedData: true,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));
  const events = partial.map((event) => ({
    ...event,
    laterInvalidatedByDelay: recomputeDelayInvalidation(event, partial),
  }));
  for (const event of events) campaignEventSchema.parse(event);
  return events;
}

export function buildSeedReleases() {
  for (const release of RELEASES) releaseRecordSchema.parse(release);
  return RELEASES;
}

export interface SeedResult {
  seeded: boolean;
  eventCount: number;
  needsVerificationCount: number;
}

/**
 * Populates an empty database, or refreshes seed rows when `SEED_VERSION` has moved on.
 * Pass `force` to reapply the seed regardless — used by the app's "reset sample data"
 * action. User-created events survive all of these paths.
 */
export async function seedDatabase(
  db: CampaignTrackerDb = defaultDb,
  { force = false } = {},
): Promise<SeedResult> {
  const storedVersion = (await db.settings.get(SEED_VERSION_KEY))?.value as number | undefined;
  const existingCount = await db.events.count();
  const needsSeed = force || existingCount === 0 || storedVersion !== SEED_VERSION;

  const events = buildSeedEvents();

  if (needsSeed) {
    await db.transaction('rw', db.events, db.releases, db.settings, async () => {
      await db.events.bulkPut(events);
      await db.releases.bulkPut(buildSeedReleases());
      await db.settings.put({ key: SEED_VERSION_KEY, value: SEED_VERSION });
    });
  }

  return {
    seeded: needsSeed,
    eventCount: await db.events.count(),
    needsVerificationCount: await db.events
      .where('verificationStatus')
      .equals('needs_verification')
      .count(),
  };
}

/** Wipes everything, including recorded predictions. Used by the "reset" action. */
export async function resetDatabase(db: CampaignTrackerDb = defaultDb): Promise<void> {
  await db.transaction('rw', db.events, db.releases, db.snapshots, db.settings, async () => {
    await Promise.all([db.events.clear(), db.releases.clear(), db.snapshots.clear(), db.settings.clear()]);
  });
  await seedDatabase(db, { force: true });
}
