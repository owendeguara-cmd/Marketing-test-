/**
 * Shared probability machinery for all three prediction models.
 *
 * Everything works on a discrete grid over the *days-before-release* axis. A prediction
 * is a probability density over that axis, and the reported bands are highest-density
 * intervals of it. Working in days-before-release rather than calendar dates is what
 * makes five campaigns spanning 2007-2026 comparable at all, and it means a change to
 * the target release date re-dates every forecast without re-fitting anything.
 *
 * A deliberate design choice: with two to four historical samples per event type, a
 * narrow interval would be false precision. Bandwidth is therefore inflated for small
 * samples (see {@link chooseBandwidth}), so two observations produce a visibly wide
 * band rather than a confident-looking one.
 */

export interface WeightedSample {
  /** Position on the days-before-release axis. */
  value: number;
  /** Relative importance; need not be normalised. */
  weight: number;
}

export interface Density {
  /** Grid positions, ascending, in whole days before release. */
  grid: number[];
  /** Probability mass at each grid point. Sums to 1. */
  mass: number[];
}

export interface Interval {
  probability: number;
  /** Larger days-before-release value — i.e. the *earlier* calendar date. */
  startDaysBefore: number;
  /** Smaller days-before-release value — i.e. the *later* calendar date. */
  endDaysBefore: number;
}

const MIN_BANDWIDTH_DAYS = 5;

/** Weighted mean of a sample set. */
export function weightedMean(samples: readonly WeightedSample[]): number {
  const total = samples.reduce((sum, s) => sum + s.weight, 0);
  if (total === 0) return 0;
  return samples.reduce((sum, s) => sum + s.value * s.weight, 0) / total;
}

/** Weighted population standard deviation. */
export function weightedStdev(samples: readonly WeightedSample[]): number {
  const total = samples.reduce((sum, s) => sum + s.weight, 0);
  if (total === 0) return 0;
  const mean = weightedMean(samples);
  const variance =
    samples.reduce((sum, s) => sum + s.weight * (s.value - mean) ** 2, 0) / total;
  return Math.sqrt(variance);
}

/**
 * Kernel width, in days.
 *
 * Starts from a Silverman-style rule, then inflates by `1 + 4/n`. That inflation is the
 * point: at n=2 it triples the width, so a forecast built on two campaigns reads as the
 * rough guess it is. At n=8 it adds only 50%. A single observation gets a width
 * proportional to how far out it sits, because a lone sample 200 days before release
 * says much less about timing than a lone sample 10 days before release.
 */
export function chooseBandwidth(samples: readonly WeightedSample[]): number {
  const n = samples.length;
  if (n === 0) return MIN_BANDWIDTH_DAYS;
  if (n === 1) return Math.max(MIN_BANDWIDTH_DAYS * 2, Math.abs(samples[0]!.value) * 0.25);
  const silverman = 1.06 * weightedStdev(samples) * n ** (-1 / 5);
  const smallSampleInflation = 1 + 4 / n;
  return Math.max(MIN_BANDWIDTH_DAYS, silverman) * smallSampleInflation;
}

function gaussian(x: number, centre: number, bandwidth: number): number {
  const z = (x - centre) / bandwidth;
  return Math.exp(-0.5 * z * z);
}

export interface DensityOptions {
  /**
   * Upper bound of the grid: the event cannot already have happened, so nothing beyond
   * today's days-before-release is possible. Conditioning on this is what makes an
   * "overdue" milestone correctly collapse toward the near future.
   */
  maxDaysBefore: number;
  /** Override the automatic bandwidth. */
  bandwidth?: number;
}

/**
 * Builds a normalised density from weighted samples, truncated to `[0, maxDaysBefore]`.
 *
 * Returns a uniform density over the window when there is nothing to fit — an honest
 * "no idea, somewhere between now and release" rather than a fabricated peak.
 */
export function buildDensity(
  samples: readonly WeightedSample[],
  options: DensityOptions,
): Density {
  const upper = Math.max(0, Math.round(options.maxDaysBefore));
  const grid = Array.from({ length: upper + 1 }, (_, i) => upper - i);

  const usable = samples.filter((s) => s.weight > 0 && Number.isFinite(s.value));
  if (usable.length === 0) {
    const uniform = 1 / grid.length;
    return { grid, mass: grid.map(() => uniform) };
  }

  const bandwidth = options.bandwidth ?? chooseBandwidth(usable);
  const raw = grid.map((x) =>
    usable.reduce((sum, s) => sum + s.weight * gaussian(x, s.value, bandwidth), 0),
  );
  const total = raw.reduce((sum, v) => sum + v, 0);
  if (total <= 0) {
    const uniform = 1 / grid.length;
    return { grid, mass: grid.map(() => uniform) };
  }
  return { grid, mass: raw.map((v) => v / total) };
}

/** Normalised weighted mixture of densities sharing a grid. */
export function mixDensities(parts: readonly { density: Density; weight: number }[]): Density {
  const usable = parts.filter((p) => p.weight > 0 && p.density.grid.length > 0);
  if (usable.length === 0) throw new Error('mixDensities requires at least one weighted density');
  const grid = usable[0]!.density.grid;
  for (const part of usable) {
    if (part.density.grid.length !== grid.length) {
      throw new Error('mixDensities requires densities on an identical grid');
    }
  }
  const combined = grid.map((_, i) =>
    usable.reduce((sum, p) => sum + p.weight * (p.density.mass[i] ?? 0), 0),
  );
  const total = combined.reduce((sum, v) => sum + v, 0);
  return { grid, mass: combined.map((v) => v / total) };
}

/**
 * Skews a density toward later calendar dates to account for residual slip risk.
 *
 * The bands are always expressed against the *currently announced* release date. If that
 * date moves, every beat moves with it — so slip risk shows up here as probability mass
 * migrating to smaller days-before-release values (later calendar dates), not as a
 * uniform widening.
 */
export function applyDelayRisk(density: Density, risk: number, shiftDays = 30): Density {
  if (risk <= 0) return density;
  const clampedRisk = Math.min(1, risk);

  // grid is descending, so a later calendar date is a *higher* index.
  const shifted = density.grid.map((_, i) => {
    const source = i - shiftDays;
    return source >= 0 ? (density.mass[source] ?? 0) : 0;
  });

  // Mass shifted past the release date is dropped rather than piled onto the final
  // grid point. Heaping it on release day would plant a spike that every
  // highest-density interval then swallows, stretching each band to T-0. Dropping and
  // renormalising keeps the shape and correctly says nothing about dates beyond the
  // currently announced release — which is what a slip would actually produce.
  const shiftedTotal = shifted.reduce((sum, v) => sum + v, 0);
  const normalisedShift =
    shiftedTotal > 0 ? shifted.map((v) => v / shiftedTotal) : density.mass.slice();

  const combined = density.mass.map(
    (v, i) => (1 - clampedRisk) * v + clampedRisk * (normalisedShift[i] ?? 0),
  );
  const total = combined.reduce((sum, v) => sum + v, 0);
  return { grid: density.grid, mass: combined.map((v) => v / total) };
}

/**
 * Highest-density interval containing at least `probability` of the mass.
 *
 * Grid points are taken in descending density order until the target mass is reached,
 * then the interval spans their extremes. Because a larger probability always selects a
 * superset of grid points, intervals are guaranteed to nest: 50% ⊆ 80% ⊆ 95%.
 */
export function highestDensityInterval(density: Density, probability: number): Interval {
  const order = density.grid
    .map((value, index) => ({ value, mass: density.mass[index] ?? 0 }))
    .sort((a, b) => b.mass - a.mass || a.value - b.value);

  let accumulated = 0;
  let lowest = Number.POSITIVE_INFINITY;
  let highest = Number.NEGATIVE_INFINITY;
  for (const point of order) {
    accumulated += point.mass;
    lowest = Math.min(lowest, point.value);
    highest = Math.max(highest, point.value);
    if (accumulated >= probability) break;
  }

  return {
    probability,
    startDaysBefore: Number.isFinite(highest) ? highest : 0,
    endDaysBefore: Number.isFinite(lowest) ? lowest : 0,
  };
}

export const DEFAULT_BAND_PROBABILITIES = [0.5, 0.8, 0.95] as const;

/** The standard 50 / 80 / 95% intervals, narrowest first. */
export function standardIntervals(density: Density): Interval[] {
  return DEFAULT_BAND_PROBABILITIES.map((p) => highestDensityInterval(density, p));
}
