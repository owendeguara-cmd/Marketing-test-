/**
 * Live database access for the UI.
 *
 * Everything reads through Dexie's `useLiveQuery`, so any write — seeding, editing an
 * event, recording a prediction — re-renders every dependent view without manual
 * invalidation.
 */

import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db.ts';
import { repository } from '../db/repository.ts';
import { seedDatabase } from '../db/seed.ts';
import { DEFAULT_WEIGHTS, type ModelWeights } from '../domain/types.ts';
import { modelWeightsSchema } from '../domain/schema.ts';

const WEIGHTS_KEY = 'modelWeights';

/** Runs seeding once on mount and reports when the database is ready. */
export function useSeededDatabase() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    seedDatabase()
      .then(() => !cancelled && setStatus('ready'))
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : String(cause));
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { status, error };
}

export function useEvents() {
  return useLiveQuery(() => repository.allEvents(), [], undefined);
}

export function useReleases() {
  return useLiveQuery(() => repository.allReleases(), [], undefined);
}

export function useSnapshots() {
  return useLiveQuery(() => repository.allSnapshots(), [], undefined);
}

export function useNeedsVerificationCount() {
  return useLiveQuery(() => repository.needsVerificationCount(), [], 0);
}

/** Model weights, persisted so a tuned configuration survives a reload. */
export function useModelWeights(): [ModelWeights, (next: ModelWeights) => void, () => void] {
  const stored = useLiveQuery(async () => {
    const row = await db.settings.get(WEIGHTS_KEY);
    const parsed = modelWeightsSchema.safeParse(row?.value);
    return parsed.success ? parsed.data : DEFAULT_WEIGHTS;
  }, []);

  const weights = stored ?? DEFAULT_WEIGHTS;

  const setWeights = useCallback((next: ModelWeights) => {
    void repository.setSetting(WEIGHTS_KEY, modelWeightsSchema.parse(next));
  }, []);

  const reset = useCallback(() => {
    void repository.setSetting(WEIGHTS_KEY, DEFAULT_WEIGHTS);
  }, []);

  return [weights, setWeights, reset];
}
