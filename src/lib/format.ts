/**
 * Presentation helpers shared across views. Kept out of components so the phrasing of
 * a probability range is defined once — the app must never render a forecast in a way
 * that reads as a single certain date.
 */

import type { Game, IsoDate, PredictionBand } from '../domain/types.ts';

const LONG_DATE = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const SHORT_DATE = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

export function formatDate(date: IsoDate): string {
  return LONG_DATE.format(new Date(`${date}T00:00:00Z`));
}

export function formatShortDate(date: IsoDate): string {
  return SHORT_DATE.format(new Date(`${date}T00:00:00Z`));
}

/** "18 Aug – 12 Sep 2026" — always a range, never a point. */
export function formatBandRange(band: PredictionBand): string {
  const start = new Date(`${band.startDate}T00:00:00Z`);
  const end = new Date(`${band.endDate}T00:00:00Z`);
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  return `${sameYear ? formatShortDate(band.startDate) : formatDate(band.startDate)} – ${formatDate(
    band.endDate,
  )}`;
}

export function formatProbability(probability: number): string {
  return `${Math.round(probability * 100)}%`;
}

/** "T-78" — days before release, the axis every campaign is compared on. */
export function formatDaysBefore(days: number | null): string {
  return days === null ? '—' : `T-${days}`;
}

export const GAME_SERIES_COLOR: Record<Game, string> = {
  GTA_IV: 'var(--series-1)',
  GTA_V: 'var(--series-2)',
  RDR: 'var(--series-3)',
  RDR2: 'var(--series-4)',
  GTA_VI: 'var(--series-5)',
};

export const BAND_COLOR: Record<string, string> = {
  '0.5': 'var(--band-50)',
  '0.8': 'var(--band-80)',
  '0.95': 'var(--band-95)',
};

export function bandColor(probability: number): string {
  return BAND_COLOR[String(probability)] ?? 'var(--band-80)';
}
