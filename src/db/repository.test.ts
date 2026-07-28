/**
 * Repository behaviour, especially the two invariants the app's credibility rests on:
 * derived fields can never drift out of step with the dates, and a recorded forecast
 * can never be rewritten after the fact.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { CampaignTrackerDb } from './db.ts';
import { Repository } from './repository.ts';
import { seedDatabase } from './seed.ts';
import { computeIntegrityHash } from './hash.ts';
import { findDerivedFieldDrift } from '../domain/derive.ts';
import { DEFAULT_WEIGHTS, type Prediction } from '../domain/types.ts';
import { predict } from '../models/index.ts';

let db: CampaignTrackerDb;
let repository: Repository;
let counter = 0;

beforeEach(async () => {
  // A fresh database per test, so ordering never matters.
  db = new CampaignTrackerDb(`test-db-${counter++}`);
  repository = new Repository(db);
  await seedDatabase(db, { force: true });
});

async function samplePrediction(): Promise<Prediction> {
  const events = await repository.allEvents();
  return predict(
    { events, weights: DEFAULT_WEIGHTS, asOf: '2026-07-27', targetReleaseDate: '2026-11-19' },
    'blended',
    'gameplay_video',
  );
}

describe('event writes', () => {
  it('computes derived fields rather than trusting the caller', async () => {
    const created = await repository.addEvent({
      game: 'GTA_VI',
      eventType: 'screenshot_release',
      announcementDate: '2026-09-01',
      releaseDateAtTime: '2026-11-19',
      sourceUrl: null,
      sourceConfidence: 'unverified',
      notes: 'test',
      verificationStatus: 'needs_verification',
    });
    expect(created.daysBeforeRelease).toBe(79);
    expect(created.isSeedData).toBe(false);
  });

  it('rejects an event that violates the schema', async () => {
    await expect(
      repository.addEvent({
        game: 'GTA_VI',
        eventType: 'screenshot_release',
        announcementDate: '2026-09-01',
        releaseDateAtTime: '2026-11-19',
        sourceUrl: null,
        // Claims to be verified with no source — the rule that keeps unsourced rows
        // from silently gaining full model weight.
        sourceConfidence: 'official',
        notes: '',
        verificationStatus: 'verified',
      }),
    ).rejects.toThrow();
  });

  it('propagates a new delay across earlier events of the same game', async () => {
    const before = await repository.allEvents();
    const gtaViBefore = before.filter(
      (event) => event.game === 'GTA_VI' && event.announcementDate < '2026-07-01',
    );
    expect(gtaViBefore.some((event) => !event.laterInvalidatedByDelay)).toBe(true);

    await repository.addEvent({
      game: 'GTA_VI',
      eventType: 'delay',
      announcementDate: '2026-07-15',
      releaseDateAtTime: '2027-03-01',
      sourceUrl: null,
      sourceConfidence: 'unverified',
      notes: 'hypothetical third delay',
      verificationStatus: 'needs_verification',
    });

    const after = await repository.allEvents();
    for (const event of after) {
      if (event.game === 'GTA_VI' && event.announcementDate < '2026-07-15') {
        expect(event.laterInvalidatedByDelay).toBe(true);
      }
    }
    // Other campaigns are untouched.
    const rdr2 = after.filter((event) => event.game === 'RDR2');
    expect(rdr2.some((event) => !event.laterInvalidatedByDelay)).toBe(true);
  });

  it('leaves no derived-field drift after any write', async () => {
    await repository.addEvent({
      game: 'RDR2',
      eventType: 'screenshot_release',
      announcementDate: '2018-07-01',
      releaseDateAtTime: '2018-10-26',
      sourceUrl: null,
      sourceConfidence: 'unverified',
      notes: '',
      verificationStatus: 'needs_verification',
    });
    expect(findDerivedFieldDrift(await repository.allEvents())).toEqual([]);
  });
});

describe('prediction snapshots are append-only', () => {
  it('exposes no way to update or delete a snapshot', () => {
    // The guarantee is structural, not conventional: there is simply no such method.
    const api = Object.getOwnPropertyNames(Repository.prototype);
    expect(api).toContain('recordSnapshot');
    expect(api.some((name) => /^(update|delete|put|clear)Snapshot/i.test(name))).toBe(false);
  });

  it('links a new forecast to the one it replaces instead of overwriting it', async () => {
    const first = await repository.recordSnapshot(await samplePrediction(), DEFAULT_WEIGHTS);
    expect(first.supersedesId).toBeNull();

    const second = await repository.recordSnapshot(await samplePrediction(), DEFAULT_WEIGHTS);
    expect(second.supersedesId).toBe(first.id);

    const history = await repository.snapshotsFor('blended', 'gameplay_video');
    expect(history).toHaveLength(2);
  });

  it('keeps an earlier forecast byte-identical after the underlying data changes', async () => {
    const original = await repository.recordSnapshot(await samplePrediction(), DEFAULT_WEIGHTS);
    const originalBands = structuredClone(original.bands);

    // Change the evidence the forecast was built on, then forecast again.
    await repository.addEvent({
      game: 'GTA_V',
      eventType: 'gameplay_video',
      announcementDate: '2013-05-01',
      releaseDateAtTime: '2013-09-17',
      sourceUrl: null,
      sourceConfidence: 'unverified',
      notes: 'extra sample',
      verificationStatus: 'needs_verification',
    });
    const revised = await repository.recordSnapshot(await samplePrediction(), DEFAULT_WEIGHTS);

    const stored = await db.snapshots.get(original.id);
    expect(stored?.bands).toEqual(originalBands);
    expect(revised.id).not.toBe(original.id);
    expect(revised.supersedesId).toBe(original.id);
  });

  it('detects a snapshot altered outside the app', async () => {
    const snapshot = await repository.recordSnapshot(await samplePrediction(), DEFAULT_WEIGHTS);
    expect(await repository.findTamperedSnapshots()).toEqual([]);

    // Simulate an out-of-band edit that makes a past forecast look better.
    await db.snapshots.put({
      ...snapshot,
      bands: snapshot.bands.map((band) => ({ ...band, startDate: '2026-08-01' })),
    });
    expect(await repository.findTamperedSnapshots()).toEqual([snapshot.id]);
  });

  it('hashes only forecast content, so bookkeeping fields do not affect integrity', async () => {
    const snapshot = await repository.recordSnapshot(await samplePrediction(), DEFAULT_WEIGHTS);
    const rehashed = await computeIntegrityHash({ ...snapshot, id: 'different', note: 'x' } as never);
    expect(rehashed).toBe(snapshot.integrityHash);
  });
});

describe('settings and export', () => {
  it('round-trips a setting', async () => {
    expect(await repository.getSetting('missing', 'fallback')).toBe('fallback');
    await repository.setSetting('missing', 42);
    expect(await repository.getSetting('missing', 0)).toBe(42);
  });

  it('exports valid JSON containing events and releases', async () => {
    const parsed = JSON.parse(await repository.exportJson());
    expect(parsed.events.length).toBeGreaterThan(0);
    expect(parsed.releases.length).toBe(5);
  });
});
