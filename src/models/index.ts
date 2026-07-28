/**
 * Entry point for running predictions.
 *
 * Every function here is pure — events and weights in, predictions out — with no
 * database or React involvement, which is what makes the models directly testable and
 * lets the UI re-run them on every slider movement without side effects.
 */

import type { EventType, ModelId, Prediction } from '../domain/types.ts';
import type { ModelInput } from './historical.ts';
import { predictHistorical } from './historical.ts';
import { predictGtaViEvidence } from './gtaviEvidence.ts';
import { predictBlended } from './blended.ts';
import { unfiredMilestones } from './common.ts';

export type { ModelInput } from './historical.ts';
export * from './common.ts';
export * from './kernel.ts';
export * from './weighting.ts';

export function predict(input: ModelInput, modelId: ModelId, eventType: EventType): Prediction {
  switch (modelId) {
    case 'historical':
      return predictHistorical(input, eventType);
    case 'gtavi_evidence':
      return predictGtaViEvidence(input, eventType);
    case 'blended':
      return predictBlended(input, eventType);
  }
}

/** Every model's forecast for one milestone — the comparison view's data source. */
export function predictAllModels(input: ModelInput, eventType: EventType): Prediction[] {
  return (['historical', 'gtavi_evidence', 'blended'] as const).map((modelId) =>
    predict(input, modelId, eventType),
  );
}

/** One model's forecast for every milestone GTA VI has not reached yet. */
export function predictAllMilestones(input: ModelInput, modelId: ModelId): Prediction[] {
  return unfiredMilestones(input.events).map((eventType) => predict(input, modelId, eventType));
}
