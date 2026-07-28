/**
 * Seed integrity.
 *
 * These tests are the automated half of requirement 9: they enforce that every shipped
 * row obeys the sourcing rules, so a future edit cannot quietly introduce an event that
 * claims to be verified without a source, or a date that contradicts its own derived
 * fields.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { CampaignTrackerDb } from './db.ts';
import { SEED_EVENTS, buildSeedEvents, buildSeedReleases, resetDatabase, seedDatabase } from './seed.ts';
import { campaignEventSchema } from '../domain/schema.ts';
import { findDerivedFieldDrift, isValidIsoDate } from '../domain/derive.ts';
import { GAMES } from '../domain/types.ts';

let db: CampaignTrackerDb;
let counter = 0;

beforeEach(() => {
  db = new CampaignTrackerDb(`seed-db-${counter++}`);
});

describe('seed data integrity', () => {
  const events = buildSeedEvents();

  it('validates every seeded event against the schema', () => {
    for (const event of events) {
      const result = campaignEventSchema.safeParse(event);
      expect(result.success, `${event.id}: ${result.error?.issues[0]?.message}`).toBe(true);
    }
  });

  it('has no derived-field drift', () => {
    expect(findDerivedFieldDrift(events)).toEqual([]);
  });

  it('uses unique, stable ids so re-seeding cannot duplicate rows', () => {
    const ids = SEED_EVENTS.map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => id.startsWith('seed_'))).toBe(true);
  });

  it('covers all five campaigns', () => {
    for (const game of GAMES) {
      expect(events.some((event) => event.game === game), game).toBe(true);
    }
  });

  it('never pairs a missing source with a verified status', () => {
    for (const event of events) {
      if (event.sourceUrl === null || event.sourceConfidence === 'unverified') {
        expect(event.verificationStatus, event.id).toBe('needs_verification');
      }
    }
  });

  it('gives every verified event a real http(s) source', () => {
    for (const event of events.filter((e) => e.verificationStatus === 'verified')) {
      expect(event.sourceUrl, event.id).toMatch(/^https?:\/\//);
    }
  });

  it('explains itself on every row that needs verification', () => {
    for (const event of events.filter((e) => e.verificationStatus === 'needs_verification')) {
      expect(event.notes.length, event.id).toBeGreaterThan(0);
    }
  });

  it('records a window label wherever no exact release date was public', () => {
    for (const event of events.filter((e) => e.releaseDateAtTime === null)) {
      expect(event.releaseWindowLabel, event.id).toBeTruthy();
      expect(event.daysBeforeRelease, event.id).toBeNull();
    }
  });

  it('marks pre-delay events as invalidated and post-delay events as not', () => {
    const gtaVi = events.filter((event) => event.game === 'GTA_VI');
    const reveal = gtaVi.find((event) => event.eventType === 'reveal_trailer');
    const preorders = gtaVi.find((event) => event.eventType === 'preorders');
    // The December 2023 reveal predates both delays; June 2026 pre-orders postdate them.
    expect(reveal?.laterInvalidatedByDelay).toBe(true);
    expect(preorders?.laterInvalidatedByDelay).toBe(false);
  });

  it('keeps release records consistent with valid dates', () => {
    const releases = buildSeedReleases();
    expect(releases).toHaveLength(5);
    for (const release of releases) {
      for (const step of release.announcedDates) {
        expect(isValidIsoDate(step.announcedOn), release.game).toBe(true);
        expect(step.date === null || isValidIsoDate(step.date), release.game).toBe(true);
        if (step.date === null) expect(step.windowLabel).toBeTruthy();
      }
    }
    expect(releases.find((r) => r.game === 'GTA_VI')?.actualReleaseDate).toBeNull();
  });
});

describe('seeding is idempotent', () => {
  it('does not duplicate rows when run repeatedly', async () => {
    const first = await seedDatabase(db);
    expect(first.seeded).toBe(true);

    const second = await seedDatabase(db);
    expect(second.seeded).toBe(false);
    expect(second.eventCount).toBe(first.eventCount);

    const forced = await seedDatabase(db, { force: true });
    expect(forced.eventCount).toBe(first.eventCount);
  });

  it('reports how many rows still need verification', async () => {
    const result = await seedDatabase(db);
    expect(result.needsVerificationCount).toBeGreaterThan(0);
    expect(result.needsVerificationCount).toBeLessThan(result.eventCount);
  });

  it('preserves user-created events across a re-seed', async () => {
    await seedDatabase(db);
    await db.events.add({
      ...buildSeedEvents()[0]!,
      id: 'user_event',
      isSeedData: false,
    });
    await seedDatabase(db, { force: true });
    expect(await db.events.get('user_event')).toBeDefined();
  });

  it('reset clears recorded predictions and restores the seed', async () => {
    await seedDatabase(db);
    await db.snapshots.add({
      id: 'snap_1',
      createdAt: new Date().toISOString(),
      modelId: 'blended',
      targetEventType: 'gameplay_video',
      targetReleaseDate: '2026-11-19',
      weightsUsed: {
        historicalWeight: 0.5,
        recencyHalfLifeYears: 8,
        delayInvalidationPenalty: 0.6,
        delayRisk: 0.1,
        unverifiedPenalty: 0.5,
      },
      bands: [],
      contributions: [],
      sampleSize: 0,
      modelConfidence: 0,
      explanation: '',
      caveats: [],
      supersedesId: null,
      integrityHash: 'x',
      note: '',
    });

    await resetDatabase(db);
    expect(await db.snapshots.count()).toBe(0);
    expect(await db.events.count()).toBe(SEED_EVENTS.length);
  });
});
