/**
 * The only sanctioned way to read and write the database.
 *
 * Two invariants are enforced here rather than left to callers:
 *
 *  1. Every write recomputes derived fields across the whole event set and validates
 *     the result, so `daysBeforeRelease` and `laterInvalidatedByDelay` can never drift
 *     out of agreement with the underlying dates.
 *  2. Prediction snapshots are append-only. This module exports no update and no
 *     delete for them, so a forecast cannot be retroactively rewritten — recording a
 *     new one links back to the version it replaces instead.
 */

import type { CampaignTrackerDb } from './db.ts';
import { db as defaultDb } from './db.ts';
import { computeIntegrityHash, verifySnapshotIntegrity } from './hash.ts';
import { campaignEventDraftSchema, campaignEventSchema } from '../domain/schema.ts';
import type { CampaignEventDraft } from '../domain/schema.ts';
import { recomputeDaysBeforeRelease, withDerivedFields } from '../domain/derive.ts';
import type {
  CampaignEvent,
  EventType,
  ModelId,
  Prediction,
  PredictionSnapshot,
  ReleaseRecord,
} from '../domain/types.ts';

function newId(prefix: string): string {
  const random =
    typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);
  return `${prefix}_${random}`;
}

export class Repository {
  constructor(private readonly db: CampaignTrackerDb = defaultDb) {}

  // -- events --------------------------------------------------------------

  async allEvents(): Promise<CampaignEvent[]> {
    const events = await this.db.events.toArray();
    return events.sort((a, b) => a.announcementDate.localeCompare(b.announcementDate));
  }

  async getEvent(id: string): Promise<CampaignEvent | undefined> {
    return this.db.events.get(id);
  }

  /**
   * Adds an event, then recomputes derived fields across every event — a new `delay`
   * can retroactively invalidate earlier events of the same game, so this cannot be a
   * purely local update.
   */
  async addEvent(draft: CampaignEventDraft): Promise<CampaignEvent> {
    const parsed = campaignEventDraftSchema.parse(draft);
    const now = new Date().toISOString();
    const event: CampaignEvent = {
      ...parsed,
      id: newId('evt'),
      daysBeforeRelease: recomputeDaysBeforeRelease(parsed),
      laterInvalidatedByDelay: false,
      isSeedData: false,
      createdAt: now,
      updatedAt: now,
    };
    campaignEventSchema.parse(event);
    await this.db.events.add(event);
    await this.refreshDerivedFields();
    return (await this.db.events.get(event.id)) ?? event;
  }

  async updateEvent(id: string, draft: CampaignEventDraft): Promise<CampaignEvent> {
    const existing = await this.db.events.get(id);
    if (!existing) throw new Error(`No such event: ${id}`);
    const parsed = campaignEventDraftSchema.parse(draft);
    const updated: CampaignEvent = {
      ...existing,
      ...parsed,
      daysBeforeRelease: recomputeDaysBeforeRelease(parsed),
      updatedAt: new Date().toISOString(),
    };
    campaignEventSchema.parse(updated);
    await this.db.events.put(updated);
    await this.refreshDerivedFields();
    return (await this.db.events.get(id)) ?? updated;
  }

  async deleteEvent(id: string): Promise<void> {
    await this.db.events.delete(id);
    await this.refreshDerivedFields();
  }

  /** Recomputes `laterInvalidatedByDelay` for every event and persists any changes. */
  async refreshDerivedFields(): Promise<void> {
    const events = await this.db.events.toArray();
    const derived = withDerivedFields(events);
    const changed = derived.filter((event, index) => {
      const before = events[index];
      return (
        before !== undefined &&
        (before.daysBeforeRelease !== event.daysBeforeRelease ||
          before.laterInvalidatedByDelay !== event.laterInvalidatedByDelay)
      );
    });
    if (changed.length > 0) await this.db.events.bulkPut(changed);
  }

  /** Events that still need a source checked (requirement 9). */
  async needsVerificationCount(): Promise<number> {
    return this.db.events.where('verificationStatus').equals('needs_verification').count();
  }

  // -- releases ------------------------------------------------------------

  async allReleases(): Promise<ReleaseRecord[]> {
    return this.db.releases.toArray();
  }

  async getRelease(game: ReleaseRecord['game']): Promise<ReleaseRecord | undefined> {
    return this.db.releases.get(game);
  }

  /**
   * Updates the release date GTA VI is currently targeting. Predictions are measured
   * against this, so it is editable — Rockstar has moved it twice already.
   */
  async setCurrentReleaseDate(game: ReleaseRecord['game'], date: string): Promise<void> {
    const record = await this.db.releases.get(game);
    if (!record) throw new Error(`No release record for ${game}`);
    await this.db.releases.put({ ...record, currentReleaseDate: date });
  }

  // -- prediction snapshots (append-only) -----------------------------------

  /**
   * Records a forecast permanently.
   *
   * There is deliberately no counterpart that edits or removes a snapshot. When a
   * forecast for the same milestone and model already exists, the new snapshot points
   * at the most recent one via `supersedesId`, so the history view can show what the
   * prediction used to say alongside what it says now.
   */
  async recordSnapshot(
    prediction: Prediction,
    weightsUsed: PredictionSnapshot['weightsUsed'],
    note = '',
  ): Promise<PredictionSnapshot> {
    const previous = await this.latestSnapshotFor(prediction.modelId, prediction.targetEventType);
    const base = {
      modelId: prediction.modelId,
      targetEventType: prediction.targetEventType,
      targetReleaseDate: prediction.targetReleaseDate,
      weightsUsed,
      bands: prediction.bands,
      contributions: prediction.contributions,
      sampleSize: prediction.sampleSize,
      modelConfidence: prediction.modelConfidence,
      explanation: prediction.explanation,
      caveats: prediction.caveats,
    };
    const snapshot: PredictionSnapshot = {
      ...base,
      id: newId('snap'),
      createdAt: new Date().toISOString(),
      supersedesId: previous?.id ?? null,
      integrityHash: await computeIntegrityHash(base),
      note,
    };
    await this.db.snapshots.add(snapshot);
    return snapshot;
  }

  async allSnapshots(): Promise<PredictionSnapshot[]> {
    const snapshots = await this.db.snapshots.toArray();
    return snapshots.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /** Snapshot history for one milestone/model pair, newest first. */
  async snapshotsFor(modelId: ModelId, targetEventType: EventType): Promise<PredictionSnapshot[]> {
    const snapshots = await this.db.snapshots
      .filter((s) => s.modelId === modelId && s.targetEventType === targetEventType)
      .toArray();
    return snapshots.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async latestSnapshotFor(
    modelId: ModelId,
    targetEventType: EventType,
  ): Promise<PredictionSnapshot | undefined> {
    return (await this.snapshotsFor(modelId, targetEventType))[0];
  }

  /** Ids of snapshots whose stored content no longer matches their integrity hash. */
  async findTamperedSnapshots(): Promise<string[]> {
    const snapshots = await this.db.snapshots.toArray();
    const checks = await Promise.all(
      snapshots.map(async (s) => ({ id: s.id, ok: await verifySnapshotIntegrity(s) })),
    );
    return checks.filter((c) => !c.ok).map((c) => c.id);
  }

  // -- settings ------------------------------------------------------------

  async getSetting<T>(key: string, fallback: T): Promise<T> {
    const row = await this.db.settings.get(key);
    return row === undefined ? fallback : (row.value as T);
  }

  async setSetting(key: string, value: unknown): Promise<void> {
    await this.db.settings.put({ key, value });
  }

  // -- import / export -----------------------------------------------------

  /** Full JSON export, so browser-local data is still portable. */
  async exportJson(): Promise<string> {
    const [events, releases, snapshots] = await Promise.all([
      this.allEvents(),
      this.allReleases(),
      this.allSnapshots(),
    ]);
    return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), events, releases, snapshots }, null, 2);
  }
}

export const repository = new Repository();
