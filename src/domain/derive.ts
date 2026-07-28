/**
 * Derived-field computation.
 *
 * `daysBeforeRelease` and `laterInvalidatedByDelay` are stored on every event so they
 * can be indexed and audited, but they are *never* hand-authored. These functions are
 * the single source of truth; validation and tests assert that stored values agree
 * with what is recomputed here.
 */

import type { CampaignEvent, Game, IsoDate } from './types.ts';

const MS_PER_DAY = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True when `value` is a well-formed `YYYY-MM-DD` date that actually exists. */
export function isValidIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(time)) return false;
  // Rejects rolled-over dates like 2024-02-31, which Date.parse would otherwise accept.
  return new Date(time).toISOString().slice(0, 10) === value;
}

/** Parses an ISO date to a UTC-midnight epoch. Throws on malformed input. */
export function toEpochDay(date: IsoDate): number {
  if (!isValidIsoDate(date)) throw new RangeError(`Invalid ISO date: ${date}`);
  return Date.parse(`${date}T00:00:00Z`) / MS_PER_DAY;
}

/** Formats a UTC-midnight epoch-day back to an ISO date. */
export function fromEpochDay(epochDay: number): IsoDate {
  return new Date(Math.round(epochDay) * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Whole days between two ISO dates (`to - from`). Negative when `to` precedes `from`. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return toEpochDay(to) - toEpochDay(from);
}

/** Shifts an ISO date by a whole number of days. */
export function addDays(date: IsoDate, days: number): IsoDate {
  return fromEpochDay(toEpochDay(date) + days);
}

/**
 * How far before the then-current release date this event landed.
 *
 * Returns null when no exact release date was public at the time — an event announced
 * against "Fall 2017" carries no measurable days-before-release signal, and inventing
 * one would quietly corrupt the historical model.
 */
export function recomputeDaysBeforeRelease(
  event: Pick<CampaignEvent, 'announcementDate' | 'releaseDateAtTime'>,
): number | null {
  if (event.releaseDateAtTime === null) return null;
  return daysBetween(event.announcementDate, event.releaseDateAtTime);
}

/**
 * Whether a later delay moved the release date this event was measured against.
 *
 * An event is invalidated when any `delay` event for the same game was announced
 * strictly after it. Those events are not discarded — Rockstar's *intent* at the time
 * is still signal — but the models down-weight them, because the target they were
 * aimed at turned out not to be the real one.
 */
export function recomputeDelayInvalidation(
  event: Pick<CampaignEvent, 'game' | 'eventType' | 'announcementDate'>,
  allEvents: readonly Pick<CampaignEvent, 'game' | 'eventType' | 'announcementDate'>[],
): boolean {
  return allEvents.some(
    (other) =>
      other.game === event.game &&
      other.eventType === 'delay' &&
      daysBetween(event.announcementDate, other.announcementDate) > 0,
  );
}

/** Recomputes every derived field across a whole event set. Pure; returns new objects. */
export function withDerivedFields(events: readonly CampaignEvent[]): CampaignEvent[] {
  return events.map((event) => ({
    ...event,
    daysBeforeRelease: recomputeDaysBeforeRelease(event),
    laterInvalidatedByDelay: recomputeDelayInvalidation(event, events),
  }));
}

/**
 * Reports events whose stored derived fields disagree with a fresh recomputation.
 * Used by tests and by the app's data-integrity check.
 */
export function findDerivedFieldDrift(events: readonly CampaignEvent[]): {
  eventId: string;
  field: 'daysBeforeRelease' | 'laterInvalidatedByDelay';
  stored: unknown;
  expected: unknown;
}[] {
  const drift: ReturnType<typeof findDerivedFieldDrift> = [];
  for (const event of events) {
    const expectedDays = recomputeDaysBeforeRelease(event);
    if (event.daysBeforeRelease !== expectedDays) {
      drift.push({
        eventId: event.id,
        field: 'daysBeforeRelease',
        stored: event.daysBeforeRelease,
        expected: expectedDays,
      });
    }
    const expectedInvalidation = recomputeDelayInvalidation(event, events);
    if (event.laterInvalidatedByDelay !== expectedInvalidation) {
      drift.push({
        eventId: event.id,
        field: 'laterInvalidatedByDelay',
        stored: event.laterInvalidatedByDelay,
        expected: expectedInvalidation,
      });
    }
  }
  return drift;
}

/** The release date a game was targeting on a given date, from its own delay events. */
export function releaseDateAsOf(
  game: Game,
  asOf: IsoDate,
  events: readonly CampaignEvent[],
): IsoDate | null {
  const priorDelays = events
    .filter(
      (event) =>
        event.game === game &&
        event.eventType === 'delay' &&
        event.releaseDateAtTime !== null &&
        daysBetween(event.announcementDate, asOf) >= 0,
    )
    .sort((a, b) => daysBetween(b.announcementDate, a.announcementDate));
  return priorDelays.at(-1)?.releaseDateAtTime ?? null;
}
