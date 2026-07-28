import { describe, expect, it } from 'vitest';
import {
  addDays,
  daysBetween,
  findDerivedFieldDrift,
  isValidIsoDate,
  recomputeDaysBeforeRelease,
  recomputeDelayInvalidation,
  releaseDateAsOf,
  withDerivedFields,
} from './derive.ts';
import type { CampaignEvent } from './types.ts';

function event(overrides: Partial<CampaignEvent> = {}): CampaignEvent {
  return {
    id: 'e1',
    game: 'RDR2',
    eventType: 'gameplay_video',
    announcementDate: '2018-08-09',
    releaseDateAtTime: '2018-10-26',
    daysBeforeRelease: 78,
    sourceUrl: 'https://example.com/a',
    sourceConfidence: 'official',
    notes: '',
    laterInvalidatedByDelay: false,
    verificationStatus: 'verified',
    isSeedData: true,
    createdAt: '1970-01-01T00:00:00.000Z',
    updatedAt: '1970-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('isValidIsoDate', () => {
  it('accepts real dates', () => {
    expect(isValidIsoDate('2026-11-19')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
  });

  it('rejects dates that do not exist rather than rolling them over', () => {
    expect(isValidIsoDate('2024-02-31')).toBe(false);
    expect(isValidIsoDate('2023-02-29')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
  });

  it('rejects malformed input', () => {
    expect(isValidIsoDate('19/11/2026')).toBe(false);
    expect(isValidIsoDate('2026-11-19T00:00:00Z')).toBe(false);
    expect(isValidIsoDate(undefined)).toBe(false);
  });
});

describe('date arithmetic', () => {
  it('counts whole days between dates', () => {
    expect(daysBetween('2018-08-09', '2018-10-26')).toBe(78);
    expect(daysBetween('2013-07-09', '2013-09-17')).toBe(70);
  });

  it('crosses a leap day correctly', () => {
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2);
    expect(daysBetween('2023-02-28', '2023-03-01')).toBe(1);
  });

  it('is symmetric with addDays', () => {
    expect(addDays('2026-11-19', -115)).toBe('2026-07-27');
    expect(daysBetween('2026-07-27', '2026-11-19')).toBe(115);
  });
});

describe('recomputeDaysBeforeRelease', () => {
  it('measures against the release date public at the time', () => {
    expect(
      recomputeDaysBeforeRelease({
        announcementDate: '2018-08-09',
        releaseDateAtTime: '2018-10-26',
      }),
    ).toBe(78);
  });

  it('returns null when only a window was public, rather than inventing a figure', () => {
    expect(
      recomputeDaysBeforeRelease({
        announcementDate: '2016-10-20',
        releaseDateAtTime: null,
      }),
    ).toBeNull();
  });
});

describe('recomputeDelayInvalidation', () => {
  const events = [
    event({ id: 'before', game: 'RDR2', announcementDate: '2017-09-28' }),
    event({ id: 'delay', game: 'RDR2', eventType: 'delay', announcementDate: '2018-02-01' }),
    event({ id: 'after', game: 'RDR2', announcementDate: '2018-08-09' }),
    event({ id: 'othergame', game: 'GTA_V', announcementDate: '2011-11-02' }),
  ];

  it('flags events announced before a later delay', () => {
    expect(recomputeDelayInvalidation(events[0]!, events)).toBe(true);
  });

  it('does not flag events announced after the last delay', () => {
    expect(recomputeDelayInvalidation(events[2]!, events)).toBe(false);
  });

  it('does not leak delays across games', () => {
    expect(recomputeDelayInvalidation(events[3]!, events)).toBe(false);
  });

  it('does not flag a delay by itself', () => {
    expect(recomputeDelayInvalidation(events[1]!, events)).toBe(false);
  });
});

describe('withDerivedFields', () => {
  it('overwrites incorrect stored values', () => {
    const stale = [
      event({ id: 'a', daysBeforeRelease: 999, laterInvalidatedByDelay: true }),
      event({
        id: 'b',
        eventType: 'delay',
        announcementDate: '2018-09-01',
        releaseDateAtTime: '2018-10-26',
        daysBeforeRelease: 55,
      }),
    ];
    const derived = withDerivedFields(stale);
    expect(derived[0]!.daysBeforeRelease).toBe(78);
    // 'a' precedes the 1 Sep delay, so it becomes invalidated.
    expect(derived[0]!.laterInvalidatedByDelay).toBe(true);
    expect(derived[1]!.laterInvalidatedByDelay).toBe(false);
  });

  it('reports drift between stored and recomputed fields', () => {
    const drifted = [event({ daysBeforeRelease: 12 })];
    const drift = findDerivedFieldDrift(drifted);
    expect(drift).toHaveLength(1);
    expect(drift[0]).toMatchObject({ field: 'daysBeforeRelease', stored: 12, expected: 78 });
  });

  it('reports no drift for a correctly derived set', () => {
    expect(findDerivedFieldDrift(withDerivedFields([event()]))).toEqual([]);
  });
});

describe('releaseDateAsOf', () => {
  const events = [
    event({
      id: 'd1',
      game: 'GTA_VI',
      eventType: 'delay',
      announcementDate: '2025-05-02',
      releaseDateAtTime: '2026-05-26',
    }),
    event({
      id: 'd2',
      game: 'GTA_VI',
      eventType: 'delay',
      announcementDate: '2025-11-06',
      releaseDateAtTime: '2026-11-19',
    }),
  ];

  it('returns the most recent target as of a date', () => {
    expect(releaseDateAsOf('GTA_VI', '2025-06-01', events)).toBe('2026-05-26');
    expect(releaseDateAsOf('GTA_VI', '2026-07-27', events)).toBe('2026-11-19');
  });

  it('returns null before any date was announced', () => {
    expect(releaseDateAsOf('GTA_VI', '2024-01-01', events)).toBeNull();
  });
});
