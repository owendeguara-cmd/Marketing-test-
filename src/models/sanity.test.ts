/**
 * Sanity check: does the historical model actually reproduce Rockstar's known rhythm?
 *
 * These assertions are anchored to real observed timings (RDR2 gameplay video T-78,
 * GTA V T-70; RDR2 launch trailer T-8, GTA V T-19). If the kernel is wrong, this is
 * where it shows up.
 */

import { describe, expect, it } from 'vitest';
import { buildSeedEvents } from '../db/seed.ts';
import { DEFAULT_WEIGHTS } from '../domain/types.ts';
import { predict, predictAllMilestones, unfiredMilestones } from './index.ts';

const ASOF = '2026-07-27';
const RELEASE = '2026-11-19';

const input = {
  events: buildSeedEvents(),
  weights: DEFAULT_WEIGHTS,
  asOf: ASOF,
  targetReleaseDate: RELEASE,
};

describe('model sanity against known Rockstar timings', () => {
  it('targets the milestones GTA VI has not reached yet', () => {
    expect(unfiredMilestones(input.events)).toEqual([
      'gameplay_video',
      'preview_event',
      'online_reveal',
      'launch_trailer',
      'review_embargo',
    ]);
  });

  it('centres the gameplay video near the observed T-70 to T-78 window', () => {
    const prediction = predict(input, 'historical', 'gameplay_video');
    const band50 = prediction.bands[0]!;
    expect(band50.probability).toBe(0.5);
    // The 50% band must actually contain both real observations, and must not be so
    // slack that it swallows the whole remaining window — an earlier version passed
    // this check only because a bug stretched every band to release day.
    expect(band50.startDaysBefore).toBeGreaterThanOrEqual(78);
    expect(band50.endDaysBefore).toBeLessThanOrEqual(70);
    expect(band50.startDaysBefore - band50.endDaysBefore).toBeLessThan(60);
  });

  it('puts the launch trailer inside the final month', () => {
    const prediction = predict(input, 'historical', 'launch_trailer');
    const band50 = prediction.bands[0]!;
    expect(band50.startDaysBefore).toBeLessThan(45);
    expect(band50.endDaysBefore).toBeGreaterThanOrEqual(0);
    expect(band50.startDaysBefore - band50.endDaysBefore).toBeLessThan(45);
  });

  it('puts the review embargo in the final fortnight', () => {
    const prediction = predict(input, 'historical', 'review_embargo');
    const band50 = prediction.bands[0]!;
    expect(band50.startDaysBefore).toBeLessThan(15);
  });

  it('never returns a band that spans the entire remaining window', () => {
    const horizon = 115; // 2026-07-27 to 2026-11-19
    for (const modelId of ['historical', 'gtavi_evidence', 'blended'] as const) {
      for (const prediction of predictAllMilestones(input, modelId)) {
        const band50 = prediction.bands[0]!;
        expect(
          band50.startDaysBefore - band50.endDaysBefore,
          `${modelId}/${prediction.targetEventType} 50% band covers the whole horizon`,
        ).toBeLessThan(horizon);
      }
    }
  });

  it('produces every milestone for every model without throwing', () => {
    for (const modelId of ['historical', 'gtavi_evidence', 'blended'] as const) {
      const predictions = predictAllMilestones(input, modelId);
      expect(predictions).toHaveLength(5);
      for (const prediction of predictions) {
        expect(prediction.bands).toHaveLength(3);
        for (const band of prediction.bands) {
          expect(band.startDate <= band.endDate).toBe(true);
        }
      }
    }
  });
});
