import type { CampaignEvent } from '../domain/types.ts';

/**
 * A seeded event as authored by hand.
 *
 * Derived fields (`daysBeforeRelease`, `laterInvalidatedByDelay`), the `isSeedData`
 * marker and timestamps are deliberately absent — the seeder computes them, so the
 * data files cannot disagree with `domain/derive`. Ids are explicit and stable so
 * re-seeding is idempotent and never duplicates rows.
 */
export type SeedEvent = Omit<
  CampaignEvent,
  'daysBeforeRelease' | 'laterInvalidatedByDelay' | 'isSeedData' | 'createdAt' | 'updatedAt'
>;
