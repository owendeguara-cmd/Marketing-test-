/**
 * Pieces shared by the three models: choosing what to forecast, turning intervals into
 * calendar bands, and scoring how much a model should be trusted.
 */

import type {
  CampaignEvent,
  EventType,
  IsoDate,
  PredictionBand,
} from '../domain/types.ts';
import { EVENT_TYPE_LABELS } from '../domain/types.ts';
import { addDays, daysBetween } from '../domain/derive.ts';
import type { Interval } from './kernel.ts';

/**
 * The canonical order Rockstar runs late-campaign beats in. Used by the GTA VI-only
 * model, which has no cross-game samples and reasons from campaign structure instead.
 */
export const LATE_CAMPAIGN_ORDER: EventType[] = [
  'gameplay_video',
  'screenshot_release',
  'preview_event',
  'online_reveal',
  'launch_trailer',
  'review_embargo',
];

/**
 * Which GTA VI milestones are still worth forecasting.
 *
 * An event type qualifies when GTA VI has not done it yet and at least one earlier
 * campaign has — so the target list is derived from the data rather than hardcoded, and
 * it shrinks automatically as beats actually land and get entered.
 */
export function unfiredMilestones(events: readonly CampaignEvent[]): EventType[] {
  const gtaViTypes = new Set(
    events.filter((e) => e.game === 'GTA_VI').map((e) => e.eventType),
  );
  const historicalTypes = new Set(
    events
      .filter((e) => e.game !== 'GTA_VI' && e.daysBeforeRelease !== null)
      .map((e) => e.eventType),
  );
  return LATE_CAMPAIGN_ORDER.filter(
    (type) => !gtaViTypes.has(type) && historicalTypes.has(type),
  );
}

/** Historical samples for one event type, excluding GTA VI and window-only events. */
export function historicalSamplesFor(
  events: readonly CampaignEvent[],
  eventType: EventType,
): CampaignEvent[] {
  return events.filter(
    (event) =>
      event.game !== 'GTA_VI' &&
      event.eventType === eventType &&
      event.daysBeforeRelease !== null,
  );
}

/** Days from `asOf` until the target release date; the ceiling for any forecast. */
export function daysUntilRelease(asOf: IsoDate, releaseDate: IsoDate): number {
  return Math.max(0, daysBetween(asOf, releaseDate));
}

/** Converts days-before-release intervals into dated bands against a release date. */
export function toBands(intervals: readonly Interval[], releaseDate: IsoDate): PredictionBand[] {
  return intervals.map((interval) => ({
    probability: interval.probability,
    startDaysBefore: interval.startDaysBefore,
    endDaysBefore: interval.endDaysBefore,
    startDate: addDays(releaseDate, -interval.startDaysBefore),
    endDate: addDays(releaseDate, -interval.endDaysBefore),
  }));
}

/**
 * How much to trust a model's own output, in [0,1].
 *
 * Dominated by sample size — this is the number the low-confidence badge reads from,
 * and with two or three observations it should not look reassuring.
 */
export function scoreConfidence(sampleSize: number, meanEvidenceQuality: number): number {
  if (sampleSize === 0) return 0.1;
  const sampleTerm = 1 - Math.exp(-sampleSize / 4);
  return Math.max(0.05, Math.min(0.95, sampleTerm * meanEvidenceQuality));
}

export function milestoneLabel(eventType: EventType): string {
  return EVENT_TYPE_LABELS[eventType];
}

/** Caveats that apply to every forecast this app produces, regardless of model. */
export function universalCaveats(releaseDate: IsoDate): string[] {
  return [
    `All ranges are measured against the currently announced release date of ${releaseDate}. If that date moves, every range moves with it.`,
    'These are probability ranges, not scheduled dates. Rockstar publishes no marketing calendar.',
  ];
}
