/**
 * Property tests for the probability machinery. These assert the things that must hold
 * for *any* input, which is where a subtle kernel bug shows up — a fixed-value test on
 * one dataset would have missed the delay-risk spike that once stretched every band to
 * release day.
 */

import { describe, expect, it } from 'vitest';
import {
  applyDelayRisk,
  buildDensity,
  chooseBandwidth,
  highestDensityInterval,
  mixDensities,
  standardIntervals,
  weightedMean,
  weightedStdev,
} from './kernel.ts';

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

describe('weighted statistics', () => {
  it('computes a weighted mean', () => {
    expect(weightedMean([{ value: 10, weight: 1 }, { value: 20, weight: 3 }])).toBe(17.5);
  });

  it('returns zero spread for identical values', () => {
    expect(weightedStdev([{ value: 5, weight: 1 }, { value: 5, weight: 2 }])).toBe(0);
  });
});

describe('chooseBandwidth', () => {
  it('inflates the width for tiny samples so two points do not look precise', () => {
    const two = chooseBandwidth([
      { value: 70, weight: 1 },
      { value: 78, weight: 1 },
    ]);
    const many = chooseBandwidth(
      [70, 72, 74, 76, 78, 80, 82, 84].map((value) => ({ value, weight: 1 })),
    );
    expect(two).toBeGreaterThan(many);
  });

  it('scales a lone sample by how far out it sits', () => {
    expect(chooseBandwidth([{ value: 200, weight: 1 }])).toBeGreaterThan(
      chooseBandwidth([{ value: 20, weight: 1 }]),
    );
  });
});

describe('buildDensity', () => {
  const samples = [
    { value: 70, weight: 1 },
    { value: 78, weight: 1 },
  ];

  it('produces a normalised density', () => {
    const density = buildDensity(samples, { maxDaysBefore: 115 });
    expect(sum(density.mass)).toBeCloseTo(1, 10);
  });

  it('covers exactly the window from release day to the horizon', () => {
    const density = buildDensity(samples, { maxDaysBefore: 115 });
    expect(density.grid[0]).toBe(115);
    expect(density.grid.at(-1)).toBe(0);
    expect(density.grid).toHaveLength(116);
  });

  it('falls back to a uniform density rather than inventing a peak', () => {
    const density = buildDensity([], { maxDaysBefore: 100 });
    expect(sum(density.mass)).toBeCloseTo(1, 10);
    expect(new Set(density.mass).size).toBe(1);
  });

  it('truncates to the horizon when the samples are already overdue', () => {
    // Samples at T-70/T-78 with only 30 days left: the beat is late, so all remaining
    // mass must sit inside the window rather than off the end of it.
    const density = buildDensity(samples, { maxDaysBefore: 30 });
    expect(sum(density.mass)).toBeCloseTo(1, 10);
    expect(density.grid[0]).toBe(30);
  });

  it('places more mass near the samples than far from them', () => {
    const density = buildDensity(samples, { maxDaysBefore: 200 });
    const at74 = density.mass[density.grid.indexOf(74)] ?? 0;
    const at5 = density.mass[density.grid.indexOf(5)] ?? 0;
    expect(at74).toBeGreaterThan(at5);
  });
});

describe('applyDelayRisk', () => {
  const base = buildDensity([{ value: 70, weight: 1 }], { maxDaysBefore: 115 });

  it('is a no-op at zero risk', () => {
    expect(applyDelayRisk(base, 0)).toBe(base);
  });

  it('stays normalised', () => {
    expect(sum(applyDelayRisk(base, 0.3).mass)).toBeCloseTo(1, 10);
  });

  it('moves probability toward later calendar dates', () => {
    const shifted = applyDelayRisk(base, 0.5);
    // Later calendar date == smaller days-before-release == higher grid index.
    const lateHalf = (density: typeof base) =>
      sum(density.mass.slice(Math.floor(density.mass.length / 2)));
    expect(lateHalf(shifted)).toBeGreaterThan(lateHalf(base));
  });

  it('does not pile mass onto release day', () => {
    const shifted = applyDelayRisk(base, 0.4);
    const atRelease = shifted.mass.at(-1) ?? 0;
    // A spike here is the bug this test exists to catch: it would drag every
    // highest-density interval out to T-0.
    expect(atRelease).toBeLessThan(0.05);
  });
});

describe('highestDensityInterval', () => {
  const density = buildDensity(
    [
      { value: 70, weight: 1 },
      { value: 78, weight: 1 },
    ],
    { maxDaysBefore: 200 },
  );

  it('nests intervals: 50% inside 80% inside 95%', () => {
    const [b50, b80, b95] = standardIntervals(density);
    expect(b50!.startDaysBefore).toBeLessThanOrEqual(b80!.startDaysBefore);
    expect(b50!.endDaysBefore).toBeGreaterThanOrEqual(b80!.endDaysBefore);
    expect(b80!.startDaysBefore).toBeLessThanOrEqual(b95!.startDaysBefore);
    expect(b80!.endDaysBefore).toBeGreaterThanOrEqual(b95!.endDaysBefore);
  });

  it('orders start after end on the days-before axis', () => {
    for (const interval of standardIntervals(density)) {
      expect(interval.startDaysBefore).toBeGreaterThanOrEqual(interval.endDaysBefore);
    }
  });

  it('brackets the observations in the 50% interval', () => {
    const b50 = highestDensityInterval(density, 0.5);
    expect(b50.startDaysBefore).toBeGreaterThanOrEqual(78);
    expect(b50.endDaysBefore).toBeLessThanOrEqual(70);
  });

  it('widens as the requested probability grows', () => {
    const narrow = highestDensityInterval(density, 0.5);
    const wide = highestDensityInterval(density, 0.95);
    expect(wide.startDaysBefore - wide.endDaysBefore).toBeGreaterThan(
      narrow.startDaysBefore - narrow.endDaysBefore,
    );
  });
});

describe('mixDensities', () => {
  const a = buildDensity([{ value: 90, weight: 1 }], { maxDaysBefore: 115 });
  const b = buildDensity([{ value: 30, weight: 1 }], { maxDaysBefore: 115 });

  it('stays normalised', () => {
    expect(sum(mixDensities([{ density: a, weight: 0.6 }, { density: b, weight: 0.4 }]).mass))
      .toBeCloseTo(1, 10);
  });

  it('reduces to one input when the other has zero weight', () => {
    const mixed = mixDensities([{ density: a, weight: 1 }, { density: b, weight: 0 }]);
    mixed.mass.forEach((value, index) => expect(value).toBeCloseTo(a.mass[index]!, 10));
  });

  it('rejects densities on mismatched grids', () => {
    const other = buildDensity([{ value: 10, weight: 1 }], { maxDaysBefore: 50 });
    expect(() => mixDensities([{ density: a, weight: 1 }, { density: other, weight: 1 }])).toThrow();
  });
});
