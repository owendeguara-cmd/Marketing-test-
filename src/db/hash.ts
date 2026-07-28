/**
 * Integrity hashing for prediction snapshots.
 *
 * A snapshot's hash covers exactly the forecast content — the weights, the bands, the
 * evidence — and deliberately excludes `id`, `createdAt`, `supersedesId` and `note`,
 * which are bookkeeping. Two snapshots produced from identical inputs therefore hash
 * identically, which is what lets the UI say "nothing actually changed" and what lets
 * {@link verifySnapshotIntegrity} detect a row that was altered after the fact.
 */

import type { PredictionSnapshot } from '../domain/types.ts';

/**
 * Deterministic JSON: object keys sorted recursively, so hashing is stable regardless
 * of the property order the runtime happens to produce.
 */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
}

/** The subset of a snapshot that the integrity hash covers. */
export type HashableSnapshot = Omit<
  PredictionSnapshot,
  'id' | 'createdAt' | 'supersedesId' | 'integrityHash' | 'note'
>;

export function hashablePayload(snapshot: HashableSnapshot): string {
  return canonicalJson({
    modelId: snapshot.modelId,
    targetEventType: snapshot.targetEventType,
    targetReleaseDate: snapshot.targetReleaseDate,
    weightsUsed: snapshot.weightsUsed,
    bands: snapshot.bands,
    contributions: snapshot.contributions,
    sampleSize: snapshot.sampleSize,
    modelConfidence: snapshot.modelConfidence,
    explanation: snapshot.explanation,
    caveats: snapshot.caveats,
  });
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export async function computeIntegrityHash(snapshot: HashableSnapshot): Promise<string> {
  return sha256Hex(hashablePayload(snapshot));
}

/**
 * Re-derives a stored snapshot's hash and compares it with the recorded one. A false
 * result means the row's forecast content was modified after it was written — which
 * the history view surfaces rather than silently trusting.
 */
export async function verifySnapshotIntegrity(snapshot: PredictionSnapshot): Promise<boolean> {
  return (await computeIntegrityHash(snapshot)) === snapshot.integrityHash;
}
