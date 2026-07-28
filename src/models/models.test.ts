/**
 * Behavioural tests for the three models: that weights do what they claim, that the
 * blend reduces to its components at the extremes, and — most importantly — that no
 * model can emit a forecast shaped like a single certain date.
 */

import { describe, expect, it } from 'vitest';
import { buildSeedEvents } from '../db/seed.ts';
import { DEFAULT_WEIGHTS, type ModelWeights } from '../domain/types.ts';
import { predict, predictAllModels } from './index.ts';

const events = buildSeedEvents();
const base = {
  events,
  weights: DEFAULT_WEIGHTS,
  asOf: '2026-07-27',
  targetReleaseDate: '2026-11-19',
};

const withWeights = (overrides: Partial<ModelWeights>) => ({
  ...base,
  weights: { ...DEFAULT_WEIGHTS, ...overrides },
});

describe('prediction shape', () => {
  it('never exposes a single expected date, only probability bands', () => {
    const prediction = predict(base, 'blended', 'gameplay_video');
    expect(Object.keys(prediction)).not.toContain('expectedDate');
    expect(prediction.bands.map((b) => b.probability)).toEqual([0.5, 0.8, 0.95]);
    for (const band of prediction.bands) {
      expect(band.startDate).not.toBe(band.endDate);
      expect(band.startDate < band.endDate).toBe(true);
    }
  });

  it('dates every band against the target release date', () => {
    const prediction = predict(base, 'historical', 'launch_trailer');
    for (const band of prediction.bands) {
      expect(band.endDate <= '2026-11-19').toBe(true);
      expect(band.startDate >= '2026-07-27').toBe(true);
    }
  });

  it('attributes every prediction to specific evidence', () => {
    const prediction = predict(base, 'historical', 'gameplay_video');
    expect(prediction.contributions.length).toBeGreaterThan(0);
    const total = prediction.contributions.reduce((sum, c) => sum + c.weight, 0);
    expect(total).toBeCloseTo(1, 6);
    // Ranked by influence, so the evidence panel reads top-down.
    const weights = prediction.contributions.map((c) => c.weight);
    expect([...weights].sort((a, b) => b - a)).toEqual(weights);
  });
});

describe('weights change the forecast', () => {
  it('a shorter recency half-life shifts influence toward the most recent campaign', () => {
    // Asserted on weight share rather than on where the band centre moves. RDR2 ran
    // *two* gameplay videos (T-78 and T-25), so leaning on recency pulls the centre
    // toward their mean rather than uniformly earlier — the centre is not a sound
    // proxy for "which campaign is winning".
    const shareOfRdr2 = (halfLifeYears: number) => {
      const prediction = predict(
        withWeights({ recencyHalfLifeYears: halfLifeYears }),
        'historical',
        'gameplay_video',
      );
      return prediction.contributions
        .filter((c) => c.game === 'RDR2')
        .reduce((sum, c) => sum + c.weight, 0);
    };
    expect(shareOfRdr2(2)).toBeGreaterThan(shareOfRdr2(25));
  });

  it('raising delay risk shifts probability to later dates', () => {
    const low = predict(withWeights({ delayRisk: 0 }), 'historical', 'gameplay_video');
    const high = predict(withWeights({ delayRisk: 0.6 }), 'historical', 'gameplay_video');
    expect(high.bands[0]!.endDaysBefore).toBeLessThanOrEqual(low.bands[0]!.endDaysBefore);
  });

  it('zeroing the unverified penalty removes unverified evidence from the ranking', () => {
    const prediction = predict(withWeights({ unverifiedPenalty: 0 }), 'historical', 'launch_trailer');
    const unverified = prediction.contributions.filter(
      (c) => c.verificationStatus === 'needs_verification',
    );
    for (const contribution of unverified) {
      expect(contribution.weight).toBe(0);
    }
  });

  it('zeroing the delay penalty removes delay-invalidated evidence', () => {
    const prediction = predict(
      withWeights({ delayInvalidationPenalty: 0 }),
      'historical',
      'story_trailer',
    );
    for (const contribution of prediction.contributions) {
      if (contribution.weightBreakdown.delayPenalty === 0) {
        expect(contribution.weight).toBe(0);
      }
    }
  });
});

describe('blended model', () => {
  it('reduces to the historical model at weight 1', () => {
    const blended = predict(withWeights({ historicalWeight: 1 }), 'blended', 'gameplay_video');
    const historical = predict(withWeights({ historicalWeight: 1 }), 'historical', 'gameplay_video');
    expect(blended.bands.map((b) => [b.startDaysBefore, b.endDaysBefore])).toEqual(
      historical.bands.map((b) => [b.startDaysBefore, b.endDaysBefore]),
    );
  });

  it('reduces to the GTA VI-only model at weight 0', () => {
    const blended = predict(withWeights({ historicalWeight: 0 }), 'blended', 'gameplay_video');
    const evidence = predict(withWeights({ historicalWeight: 0 }), 'gtavi_evidence', 'gameplay_video');
    expect(blended.bands.map((b) => [b.startDaysBefore, b.endDaysBefore])).toEqual(
      evidence.bands.map((b) => [b.startDaysBefore, b.endDaysBefore]),
    );
  });

  it('widens when the two models disagree', () => {
    const width = (p: ReturnType<typeof predict>) =>
      p.bands[0]!.startDaysBefore - p.bands[0]!.endDaysBefore;
    const [historical, evidence, blended] = predictAllModels(base, 'gameplay_video');
    expect(width(blended!)).toBeGreaterThanOrEqual(
      Math.min(width(historical!), width(evidence!)),
    );
  });
});

describe('the GTA VI-only model stays independent', () => {
  it('ignores historical campaigns entirely', () => {
    const onlyGtaVi = events.filter((event) => event.game === 'GTA_VI');
    const full = predict(base, 'gtavi_evidence', 'launch_trailer');
    const stripped = predict({ ...base, events: onlyGtaVi }, 'gtavi_evidence', 'launch_trailer');
    expect(stripped.bands).toEqual(full.bands);
  });

  it('cites only GTA VI events as evidence', () => {
    const prediction = predict(base, 'gtavi_evidence', 'gameplay_video');
    expect(prediction.contributions.length).toBeGreaterThan(0);
    for (const contribution of prediction.contributions) {
      expect(contribution.game).toBe('GTA_VI');
    }
  });
});

describe('confidence reporting', () => {
  it('reports the real sample size and flags thin evidence', () => {
    const thin = predict(base, 'historical', 'preview_event');
    expect(thin.sampleSize).toBeLessThan(3);
    expect(thin.caveats.join(' ')).toMatch(/historical observation/i);
  });

  it('always carries the caveat that ranges depend on the announced release date', () => {
    for (const prediction of predictAllModels(base, 'launch_trailer')) {
      expect(prediction.caveats.join(' ')).toContain('2026-11-19');
    }
  });
});
