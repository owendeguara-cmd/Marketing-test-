/**
 * Model B — GTA VI-only evidence.
 *
 * Uses nothing from earlier campaigns. That constraint is the whole point: if the two
 * models disagree, the disagreement is informative, and it would not be if Model B were
 * quietly reading GTA V's numbers.
 *
 * What GTA VI evidence actually exists about *when* the remaining beats land:
 *
 *  - Marketing is demonstrably underway. Pre-orders opened 25 June 2026 (T-147) and
 *    editions and pricing were confirmed the day before, so the campaign has entered
 *    its final phase.
 *  - There is a hard anchor near the end. Digital preload is scheduled for 12 November
 *    2026, one week before release, which brackets how late the last beats can be.
 *  - The remaining beats have a natural order (gameplay footage, previews, online
 *    reveal, launch trailer, reviews) and Rockstar has not run them out of order.
 *  - GTA VI has been delayed twice, so its dates carry more slip risk than a campaign
 *    with a clean record.
 *
 * From that, the model spreads the remaining milestones across the window between today
 * and the launch-week anchor, in campaign order, with wide bands. It is deliberately
 * cruder than Model A — ordering and two anchors are weak evidence, and the output
 * should look like it.
 */

import type {
  CampaignEvent,
  EventType,
  EvidenceContribution,
  Prediction,
} from '../domain/types.ts';
import { GAME_LABELS } from '../domain/types.ts';
import { applyDelayRisk, buildDensity, standardIntervals, type Density } from './kernel.ts';
import { combineWeight, weightBreakdownFor } from './weighting.ts';
import type { ModelInput, ModelOutput } from './historical.ts';
import {
  LATE_CAMPAIGN_ORDER,
  daysUntilRelease,
  milestoneLabel,
  scoreConfidence,
  toBands,
  universalCaveats,
} from './common.ts';

/**
 * Days before release of the launch-week anchor: GTA VI's announced digital preload,
 * 12 November 2026 against a 19 November release. Nothing in the campaign is expected
 * to land after it.
 */
const LAUNCH_WEEK_ANCHOR_DAYS = 7;

/** GTA VI events that establish the campaign's pace, and so justify the anchors. */
const ANCHOR_EVENT_TYPES: EventType[] = ['preorders', 'editions', 'delay', 'earnings_call'];

export function gtaViEvidenceDensity(input: ModelInput, eventType: EventType): ModelOutput {
  const { events, weights, asOf, targetReleaseDate } = input;
  const horizon = daysUntilRelease(asOf, targetReleaseDate);

  // The remaining sequence is derived from GTA VI's own record only — the canonical
  // beat order minus what GTA VI has already done. Using the app-wide target list here
  // would quietly reintroduce a historical dependency, because that list also requires
  // an earlier campaign to have run the beat, and the model's whole claim is that it
  // reads nothing from other games.
  const alreadyDone = new Set(
    events.filter((event) => event.game === 'GTA_VI').map((event) => event.eventType),
  );
  const remaining = LATE_CAMPAIGN_ORDER.filter((type) => !alreadyDone.has(type));
  const order = remaining.length > 0 ? remaining : LATE_CAMPAIGN_ORDER;
  const position = order.indexOf(eventType);

  // Spread the remaining beats evenly between today and the launch-week anchor, in
  // campaign order. The last beat sits on the anchor itself.
  const anchor = Math.min(LAUNCH_WEEK_ANCHOR_DAYS, horizon);
  const step = order.length > 0 ? (horizon - anchor) / order.length : 0;
  const centre =
    position >= 0 ? Math.max(anchor, horizon - step * (position + 1)) : horizon / 2;

  // Ordering plus two anchors is weak evidence, so the kernel is wide by construction:
  // roughly the spacing between consecutive beats.
  const bandwidth = Math.max(10, step * 0.9);

  const anchorEvents = events.filter(
    (event) => event.game === 'GTA_VI' && ANCHOR_EVENT_TYPES.includes(event.eventType),
  );
  const weighted = anchorEvents.map((event) => {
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
      rationale: rationaleFor(event),
    }))
    .sort((a, b) => b.weight - a.weight);

  const density: Density = applyDelayRisk(
    buildDensity([{ value: centre, weight: 1 }], { maxDaysBefore: horizon, bandwidth }),
    weights.delayRisk,
  );

  // Zero, deliberately. `sampleSize` counts *observations of this beat's timing*, and
  // this model has none — it positions the beat structurally from campaign order and
  // two anchors. The anchor events appear in `contributions` because they justify the
  // placement, but counting them as timing samples would inflate the number and
  // suppress the low-confidence badge on forecasts that deserve it.
  return { density, contributions, sampleSize: 0 };
}

function rationaleFor(event: CampaignEvent): string {
  switch (event.eventType) {
    case 'preorders':
      return `Pre-orders opened ${event.daysBeforeRelease} days before release, showing the campaign had entered its final phase.`;
    case 'editions':
      return `Editions and pricing were confirmed at T-${event.daysBeforeRelease}, immediately before pre-orders.`;
    case 'delay':
      return `A delay announced on ${event.announcementDate} reset the release date, and is why this campaign carries above-average slip risk.`;
    case 'earnings_call':
      return `Investor commentary on ${event.announcementDate} bears on when Rockstar said marketing would run.`;
    default:
      return `${GAME_LABELS[event.game]} ${milestoneLabel(event.eventType).toLowerCase()} on ${event.announcementDate}.`;
  }
}

export function predictGtaViEvidence(input: ModelInput, eventType: EventType): Prediction {
  const { density, contributions, sampleSize } = gtaViEvidenceDensity(input, eventType);
  const meanQuality =
    contributions.length === 0
      ? 0
      : contributions.reduce((sum, c) => sum + c.weightBreakdown.confidence, 0) /
        contributions.length;

  const delayCount = contributions.filter((c) => c.eventType === 'delay').length;
  const caveats = [
    ...universalCaveats(input.targetReleaseDate),
    'This model uses no data from earlier Rockstar campaigns. It positions each remaining beat by campaign order between today and launch week, so its ranges are wide by design.',
  ];
  if (delayCount >= 2) {
    caveats.push(
      `GTA VI has already been delayed ${delayCount} times, so its announced dates have a weaker track record than a first-date campaign.`,
    );
  }
  if (contributions.some((c) => c.verificationStatus === 'needs_verification')) {
    caveats.push(
      'Some anchoring GTA VI evidence — including the reported investor commentary about marketing timing — still needs verification.',
    );
  }

  const explanation =
    `Positioned from GTA VI's own campaign: pre-orders and editions confirm marketing is in its final phase, and the announced 12 November preload brackets how late the remaining beats can run. ` +
    `The ${milestoneLabel(eventType).toLowerCase()} is placed by its position in the remaining sequence, not by what earlier games did.`;

  return {
    modelId: 'gtavi_evidence',
    targetEventType: eventType,
    targetReleaseDate: input.targetReleaseDate,
    bands: toBands(standardIntervals(density), input.targetReleaseDate),
    sampleSize,
    // Capped well below the historical model: ordering is genuinely weaker evidence
    // than measured timings, and the confidence score should say so.
    modelConfidence: Math.min(0.5, scoreConfidence(sampleSize, meanQuality)),
    contributions,
    explanation,
    caveats: [
      ...caveats,
      'This model has no direct observations of when this beat lands — it is positioned by campaign order, which is why its sample count is zero.',
    ],
  };
}
