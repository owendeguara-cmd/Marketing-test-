import { describe, expect, it } from 'vitest';
import { campaignEventDraftSchema, campaignEventSchema } from './schema.ts';
import type { CampaignEvent } from './types.ts';

function valid(overrides: Partial<CampaignEvent> = {}): CampaignEvent {
  return {
    id: 'e1',
    game: 'RDR2',
    eventType: 'gameplay_video',
    announcementDate: '2018-08-09',
    releaseDateAtTime: '2018-10-26',
    daysBeforeRelease: 78,
    sourceUrl: 'https://www.rockstargames.com/newswire/article/x',
    sourceConfidence: 'official',
    notes: 'note',
    laterInvalidatedByDelay: false,
    verificationStatus: 'verified',
    isSeedData: true,
    createdAt: '1970-01-01T00:00:00.000Z',
    updatedAt: '1970-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('campaignEventSchema', () => {
  it('accepts a well-formed event', () => {
    expect(campaignEventSchema.safeParse(valid()).success).toBe(true);
  });

  it('rejects an event claiming to be verified with no source', () => {
    const result = campaignEventSchema.safeParse(
      valid({ sourceUrl: null, sourceConfidence: 'community' }),
    );
    expect(result.success).toBe(false);
    expect(result.error?.issues.some((i) => i.path.includes('verificationStatus'))).toBe(true);
  });

  it('allows a sourceless event when it is flagged as needing verification', () => {
    expect(
      campaignEventSchema.safeParse(
        valid({
          sourceUrl: null,
          sourceConfidence: 'unverified',
          verificationStatus: 'needs_verification',
        }),
      ).success,
    ).toBe(true);
  });

  it('rejects unverified source confidence paired with verified status', () => {
    expect(
      campaignEventSchema.safeParse(valid({ sourceConfidence: 'unverified' })).success,
    ).toBe(false);
  });

  it('rejects a stored daysBeforeRelease that disagrees with the dates', () => {
    const result = campaignEventSchema.safeParse(valid({ daysBeforeRelease: 40 }));
    expect(result.success).toBe(false);
    expect(result.error?.issues.some((i) => i.path.includes('daysBeforeRelease'))).toBe(true);
  });

  it('rejects an event announced after the release date it was measured against', () => {
    const result = campaignEventSchema.safeParse(
      valid({ announcementDate: '2018-11-01', daysBeforeRelease: -6 }),
    );
    expect(result.success).toBe(false);
  });

  it('rejects a malformed date', () => {
    expect(
      campaignEventSchema.safeParse(valid({ announcementDate: '2018-02-31' })).success,
    ).toBe(false);
  });

  it('rejects a non-http source URL', () => {
    expect(
      campaignEventSchema.safeParse(valid({ sourceUrl: 'javascript:alert(1)' })).success,
    ).toBe(false);
  });

  it('requires a window label when no exact release date was public', () => {
    const withoutLabel = campaignEventSchema.safeParse(
      valid({ releaseDateAtTime: null, daysBeforeRelease: null }),
    );
    expect(withoutLabel.success).toBe(false);

    const withLabel = campaignEventSchema.safeParse(
      valid({
        releaseDateAtTime: null,
        daysBeforeRelease: null,
        releaseWindowLabel: 'Fall 2017',
      }),
    );
    expect(withLabel.success).toBe(true);
  });
});

describe('campaignEventDraftSchema', () => {
  it('does not require derived fields, ids or timestamps', () => {
    const result = campaignEventDraftSchema.safeParse({
      game: 'GTA_VI',
      eventType: 'gameplay_video',
      announcementDate: '2026-09-01',
      releaseDateAtTime: '2026-11-19',
      sourceUrl: null,
      sourceConfidence: 'unverified',
      notes: '',
      verificationStatus: 'needs_verification',
    });
    expect(result.success).toBe(true);
  });

  it('enforces the same source/verification rule as the full schema', () => {
    expect(
      campaignEventDraftSchema.safeParse({
        game: 'GTA_VI',
        eventType: 'gameplay_video',
        announcementDate: '2026-09-01',
        releaseDateAtTime: '2026-11-19',
        sourceUrl: null,
        sourceConfidence: 'official',
        notes: '',
        verificationStatus: 'verified',
      }).success,
    ).toBe(false);
  });
});
