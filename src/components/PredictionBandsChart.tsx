/**
 * Nested 50 / 80 / 95% intervals for one milestone, on a calendar axis.
 *
 * Drawn by hand rather than with a chart library: the mark is three concentric ranges
 * plus two reference lines, which is simpler as positioned divs than as a coerced bar
 * chart, and it keeps the nesting visually literal — the 50% band sits inside the 80%,
 * which sits inside the 95%.
 *
 * Bands use a single-hue ordinal ramp (validated: monotone lightness, visible step
 * gaps, light end clear of the surface) because probability is ordered magnitude, not
 * identity.
 */

import type { IsoDate, PredictionBand } from '../domain/types.ts';
import { bandColor, formatBandRange, formatProbability, formatShortDate } from '../lib/format.ts';
import { daysBetween } from '../domain/derive.ts';

interface Props {
  bands: PredictionBand[];
  asOf: IsoDate;
  releaseDate: IsoDate;
  /** Milestone name, used in the accessible description. */
  label: string;
}

export function PredictionBandsChart({ bands, asOf, releaseDate, label }: Props) {
  const horizon = Math.max(1, daysBetween(asOf, releaseDate));

  /** Maps a days-before-release value to a left-to-right percentage (today → release). */
  const toPercent = (daysBefore: number) =>
    Math.min(100, Math.max(0, ((horizon - daysBefore) / horizon) * 100));

  // Widest first, so narrower bands paint on top.
  const ordered = [...bands].sort((a, b) => b.probability - a.probability);

  return (
    <figure className="bands" aria-label={`Probability ranges for the GTA VI ${label}`}>
      <div className="bands__track">
        {ordered.map((band) => {
          const left = toPercent(band.startDaysBefore);
          const right = toPercent(band.endDaysBefore);
          return (
            <div
              key={band.probability}
              className="bands__band"
              style={{
                left: `${left}%`,
                width: `${Math.max(0.6, right - left)}%`,
                background: bandColor(band.probability),
              }}
              title={`${formatProbability(band.probability)}: ${formatBandRange(band)}`}
            />
          );
        })}
        <div className="bands__marker bands__marker--now" style={{ left: '0%' }} />
        <div className="bands__marker bands__marker--release" style={{ left: '100%' }} />
      </div>

      <div className="bands__axis">
        <span>{formatShortDate(asOf)} (today)</span>
        <span>{formatShortDate(releaseDate)} (release)</span>
      </div>

      <figcaption className="bands__key">
        {[...bands]
          .sort((a, b) => a.probability - b.probability)
          .map((band) => (
            <span className="legend__item" key={band.probability}>
              <span
                className="legend__swatch"
                style={{ background: bandColor(band.probability) }}
                aria-hidden="true"
              />
              <strong>{formatProbability(band.probability)}</strong>
              <span className="muted">{formatBandRange(band)}</span>
            </span>
          ))}
      </figcaption>
    </figure>
  );
}
