/**
 * Model A — Historical Rockstar.
 *
 * Reads the timing of the same beat across GTA IV, GTA V, Red Dead Redemption and
 * RDR2, measured in days before whatever release date was public at the time, and fits
 * a weighted density to those observations.
 *
 * The assumption it makes, stated plainly: Rockstar runs its campaigns to a consistent
 * rhythm relative to launch, and GTA VI will follow it. That assumption is strongest
 * for the late beats — RDR2 put its gameplay video at T-78 and GTA V at T-70 — and
 * weakest for anything that only one prior campaign did.
 */

import type {
  CampaignEvent,
  EventType,
  IsoDate,
  ModelWeights,
  Prediction,
  EvidenceContribution,
} from '../domain/types.ts';
import { GAME_LABELS } from '../domain/types.ts';
import {
  applyDelayRisk,
  buildDensity,
  standardIntervals,
  type Density,
  type WeightedSample,
} from './kernel.ts';
import { combineWeight, weightBreakdownFor } from './weighting.ts';
import {
  daysUntilRelease,
  historicalSamplesFor,
  milestoneLabel,
  scoreConfidence,
  toBands,
  universalCaveats,
} from './common.ts';

export interface ModelInput {
  events: readonly CampaignEvent[];
  weights: ModelWeights;
  /** Date the forecast is made on; nothing can be predicted into the past. */
  asOf: IsoDate;
  targetReleaseDate: IsoDate;
}

export interface ModelOutput {
  density: Density;
  contributions: EvidenceContribution[];
  sampleSize: number;
}

/** The density and evidence attribution, without packaging into a `Prediction`. */
export function historicalDensity(input: ModelInput, eventType: EventType): ModelOutput {
  const { events, weights, asOf, targetReleaseDate } = input;
  const supporting = historicalSamplesFor(events, eventType);

  const weighted = supporting.map((event) => {
    const breakdown = weightBreakdownFor(event, weights, asOf);
    return { event, breakdown, weight: combineWeight(breakdown) };
  });

  const totalWeight = weighted.reduce((sum, w) => sum + w.weight, 0);
  const contributions: EvidenceContribution[] = weighted
    .map(({ event, breakdown, weight }) => ({
      eventId: event.id,
      game: event.game,
      eventType: event.eventType,
      announcementDate: event.announcementDate,
      daysBeforeRelease: event.daysBeforeRelease ?? 0,
      weight: totalWeight > 0 ? weight / totalWeight : 0,
      weightBreakdown: breakdown,
      sourceUrl: event.sourceUrl,
      sourceConfidence: event.sourceConfidence,
      verificationStatus: event.verificationStatus,
      rationale: `${GAME_LABELS[event.game]} ran its ${milestoneLabel(event.eventType).toLowerCase()} ${event.daysBeforeRelease} days before release${
        event.laterInvalidatedByDelay ? ', against a date that later moved' : ''
      }.`,
    }))
    .sort((a, b) => b.weight - a.weight);

  const samples: WeightedSample[] = weighted.map(({ event, weight }) => ({
    value: event.daysBeforeRelease ?? 0,
    weight,
  }));

  const density = applyDelayRisk(
    buildDensity(samples, { maxDaysBefore: daysUntilRelease(asOf, targetReleaseDate) }),
    weights.delayRisk,
  );

  return { density, contributions, sampleSize: supporting.length };
}

export function predictHistorical(input: ModelInput, eventType: EventType): Prediction {
  const { density, contributions, sampleSize } = historicalDensity(input, eventType);
  const meanQuality =
    contributions.length === 0
      ? 0
      : contributions.reduce((sum, c) => sum + c.weightBreakdown.confidence, 0) /
        contributions.length;

  const caveats = [...universalCaveats(input.targetReleaseDate)];
  if (sampleSize === 0) {
    caveats.push(
      `No earlier Rockstar campaign in this dataset recorded a ${milestoneLabel(eventType).toLowerCase()}, so this range is a uniform spread across the remaining window rather than a fitted estimate.`,
    );
  } else if (sampleSize < 3) {
    caveats.push(
      `Fitted to only ${sampleSize} historical observation${sampleSize === 1 ? '' : 's'}. The interval is deliberately wide; treat it as a rough guide.`,
    );
  }
  if (contributions.some((c) => c.verificationStatus === 'needs_verification')) {
    caveats.push('Some supporting events still need their sources verified.');
  }
  if (input.weights.delayRisk > 0) {
    caveats.push(
      `A ${Math.round(input.weights.delayRisk * 100)}% residual delay risk has been applied, shifting some probability to later dates.`,
    );
  }

  const top = contributions.slice(0, 3);
  const explanation =
    top.length === 0
      ? `No comparable historical beat was found, so this range spans the whole remaining window.`
      : `Fitted to ${sampleSize} earlier Rockstar campaign${sampleSize === 1 ? '' : 's'}, led by ${top
          .map(
            (c) =>
              `${GAME_LABELS[c.game]} at T-${c.daysBeforeRelease} (weight ${(c.weight * 100).toFixed(0)}%)`,
          )
          .join(', ')}.`;

  return {
    modelId: 'historical',
    targetEventType: eventType,
    targetReleaseDate: input.targetReleaseDate,
    bands: toBands(standardIntervals(density), input.targetReleaseDate),
    sampleSize,
    modelConfidence: scoreConfidence(sampleSize, meanQuality),
    contributions,
    explanation,
    caveats,
  };
}
