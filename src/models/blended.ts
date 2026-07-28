/**
 * Model C — Blended.
 *
 * A weighted mixture of the two densities, not an average of their bands. Mixing the
 * distributions means that when the models disagree the blend widens honestly, and when
 * they agree it tightens — averaging the endpoints would do neither.
 *
 * At `historicalWeight` 1 or 0 the blend reduces exactly to Model A or Model B, which
 * is asserted in the tests.
 */

import type { EventType, EvidenceContribution, Prediction } from '../domain/types.ts';
import { GAME_LABELS } from '../domain/types.ts';
import { mixDensities, standardIntervals } from './kernel.ts';
import { historicalDensity, type ModelInput } from './historical.ts';
import { gtaViEvidenceDensity } from './gtaviEvidence.ts';
import { milestoneLabel, scoreConfidence, toBands, universalCaveats } from './common.ts';

export function predictBlended(input: ModelInput, eventType: EventType): Prediction {
  const historicalWeight = Math.min(1, Math.max(0, input.weights.historicalWeight));
  const evidenceWeight = 1 - historicalWeight;

  const historical = historicalDensity(input, eventType);
  const evidence = gtaViEvidenceDensity(input, eventType);

  const density = mixDensities([
    { density: historical.density, weight: historicalWeight },
    { density: evidence.density, weight: evidenceWeight },
  ]);

  // Contributions are rescaled by their model's share of the blend, so the evidence
  // panel shows each event's influence on *this* forecast rather than on its own model.
  const contributions: EvidenceContribution[] = [
    ...historical.contributions.map((c) => ({
      ...c,
      weight: c.weight * historicalWeight,
      rationale: `${c.rationale} (historical model, ${Math.round(historicalWeight * 100)}% of the blend)`,
    })),
    ...evidence.contributions.map((c) => ({
      ...c,
      weight: c.weight * evidenceWeight,
      rationale: `${c.rationale} (GTA VI-only model, ${Math.round(evidenceWeight * 100)}% of the blend)`,
    })),
  ]
    .filter((c) => c.weight > 0)
    .sort((a, b) => b.weight - a.weight);

  // The historical count only. The GTA VI-only half contributes structure, not timing
  // observations, so adding its anchor count here would make a forecast resting on a
  // single real observation look well-evidenced.
  const sampleSize = historical.sampleSize;
  const meanQuality =
    contributions.length === 0
      ? 0
      : contributions.reduce((sum, c) => sum + c.weightBreakdown.confidence, 0) /
        contributions.length;

  const caveats = [...universalCaveats(input.targetReleaseDate)];
  if (historical.sampleSize < 3) {
    caveats.push(
      `The historical half of this blend rests on only ${historical.sampleSize} observation${
        historical.sampleSize === 1 ? '' : 's'
      }.`,
    );
  }
  if (contributions.some((c) => c.verificationStatus === 'needs_verification')) {
    caveats.push('Some contributing evidence still needs its source verified.');
  }

  const leader = contributions[0];
  const explanation =
    `Blends the historical Rockstar fit (${Math.round(historicalWeight * 100)}%) with GTA VI's own campaign evidence (${Math.round(
      evidenceWeight * 100,
    )}%) for the ${milestoneLabel(eventType).toLowerCase()}.` +
    (leader
      ? ` The single largest input is ${GAME_LABELS[leader.game]} ${milestoneLabel(leader.eventType).toLowerCase()} on ${leader.announcementDate} at ${Math.round(leader.weight * 100)}%.`
      : '');

  return {
    modelId: 'blended',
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
