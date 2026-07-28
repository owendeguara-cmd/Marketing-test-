/**
 * How much each piece of evidence counts.
 *
 * Kept separate from the models so the weight a given event receives is computed in
 * exactly one place, and so the evidence panel can show the same breakdown the model
 * actually used rather than a re-derivation that might drift from it.
 */

import type { CampaignEvent, ModelWeights, SourceConfidence } from '../domain/types.ts';
import { daysBetween } from '../domain/derive.ts';

/** Relative trust in each class of source. */
export const SOURCE_CONFIDENCE_FACTOR: Record<SourceConfidence, number> = {
  official: 1,
  reported: 0.85,
  community: 0.6,
  unverified: 0.3,
};

export interface WeightBreakdown {
  recency: number;
  confidence: number;
  delayPenalty: number;
}

/**
 * Exponential decay on age, so RDR2 (2018) counts for meaningfully more than GTA IV
 * (2008). The half-life is user-adjustable: a long half-life flattens the difference,
 * a short one makes the forecast essentially "what RDR2 did".
 */
export function recencyWeight(event: CampaignEvent, asOf: string, halfLifeYears: number): number {
  const years = daysBetween(event.announcementDate, asOf) / 365.25;
  if (years <= 0) return 1;
  return 0.5 ** (years / Math.max(0.5, halfLifeYears));
}

/**
 * Source quality, discounted further when the row has not been verified. This is what
 * stops an unsourced placeholder from quietly carrying the same weight as a Rockstar
 * Newswire post.
 */
export function confidenceWeight(event: CampaignEvent, weights: ModelWeights): number {
  const base = SOURCE_CONFIDENCE_FACTOR[event.sourceConfidence];
  const verificationFactor =
    event.verificationStatus === 'needs_verification' ? weights.unverifiedPenalty : 1;
  return base * verificationFactor;
}

/**
 * Discount for events whose release target later moved. They are not discarded —
 * Rockstar's intent at the time is still signal about campaign shape — but the date
 * they were aimed at turned out not to be the real one.
 */
export function delayPenaltyWeight(event: CampaignEvent, weights: ModelWeights): number {
  return event.laterInvalidatedByDelay ? weights.delayInvalidationPenalty : 1;
}

export function weightBreakdownFor(
  event: CampaignEvent,
  weights: ModelWeights,
  asOf: string,
): WeightBreakdown {
  return {
    recency: recencyWeight(event, asOf, weights.recencyHalfLifeYears),
    confidence: confidenceWeight(event, weights),
    delayPenalty: delayPenaltyWeight(event, weights),
  };
}

export function combineWeight(breakdown: WeightBreakdown): number {
  return breakdown.recency * breakdown.confidence * breakdown.delayPenalty;
}
