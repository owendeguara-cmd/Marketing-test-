/**
 * SAMPLE DATA — Grand Theft Auto VI campaign (currently targeting 19 November 2026).
 *
 * This is the live campaign the app forecasts against. Two things about it matter for
 * the models:
 *
 *  1. Two delays have already happened (2025 → 26 May 2026 → 19 Nov 2026), so every
 *     event before November 2025 was measured against a release date that later moved.
 *     Those rows are automatically flagged and down-weighted.
 *  2. Pre-orders opened at T-147, far later relative to launch than GTA V (T-117 with
 *     editions bundled) or RDR2 (T-144). The GTA VI-only model reads the campaign's
 *     pace forward from beats like this one rather than from other games.
 *
 * Quoted statements are paraphrased, never reproduced as verbatim quotes, because the
 * underlying transcripts could not be reached from this environment.
 */

import type { SeedEvent } from './types.ts';

const GTA6_TARGET = '2026-11-19';

export const GTA_VI_EVENTS: SeedEvent[] = [
  {
    id: 'seed_gta6_reveal_trailer',
    game: 'GTA_VI',
    eventType: 'reveal_trailer',
    announcementDate: '2023-12-04',
    releaseDateAtTime: null,
    releaseWindowLabel: '2025',
    sourceUrl:
      'https://www.gamingbible.com/news/gta-6-reveal-and-delay-timeline-charts-the-course-to-pre-orders-232520-20260519',
    sourceConfidence: 'reported',
    notes:
      'Trailer 1, introducing Lucia, Jason, Vice City and Leonida. Rockstar published it ahead of schedule after the trailer leaked the previous day. The window given was 2025.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_gta6_delay_1',
    game: 'GTA_VI',
    eventType: 'delay',
    announcementDate: '2025-05-02',
    releaseDateAtTime: '2026-05-26',
    sourceUrl:
      'https://www.gamingbible.com/news/gta-6-reveal-and-delay-timeline-charts-the-course-to-pre-orders-232520-20260519',
    sourceConfidence: 'reported',
    notes: 'First delay: the 2025 window was replaced with a firm date of 26 May 2026.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_gta6_trailer_2',
    game: 'GTA_VI',
    eventType: 'story_trailer',
    announcementDate: '2025-05-06',
    releaseDateAtTime: '2026-05-26',
    sourceUrl: 'https://www.aol.com/surprise-gta-6-trailer-drops-142857949.html',
    sourceConfidence: 'reported',
    notes:
      'Trailer 2, released four days after the delay and immediately before a Take-Two earnings call — Rockstar pairing bad news with new footage.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_gta6_delay_2',
    game: 'GTA_VI',
    eventType: 'delay',
    announcementDate: '2025-11-06',
    releaseDateAtTime: GTA6_TARGET,
    sourceUrl:
      'https://www.rockstargames.com/newswire/article/ak3ak31a49a221/grand-theft-auto-vi-is-now-set-to-launch-november-19-2026',
    sourceConfidence: 'official',
    notes:
      'Second delay: 26 May 2026 → 19 November 2026, with Rockstar apologising for the additional wait and citing polish. This is the date all current predictions are measured against.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_gta6_earnings_feb_2026',
    game: 'GTA_VI',
    eventType: 'earnings_call',
    announcementDate: '2026-02-03',
    releaseDateAtTime: GTA6_TARGET,
    sourceUrl:
      'https://happygamer.com/gta-6-launch-marketing-summer-2026-take-two-earnings-call-154240/',
    sourceConfidence: 'reported',
    notes:
      'Take-Two Q3 FY2026 call. Reported to include management stating that Rockstar\'s launch marketing would begin in summer 2026 and expressing confidence in the November date. NEEDS VERIFICATION — this is a paraphrase of secondary coverage, not the transcript. The "marketing starts in summer" signal is a significant input to the GTA VI-only model, so verify it before leaning on that prediction.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gta6_earnings_may_2026',
    game: 'GTA_VI',
    eventType: 'earnings_call',
    announcementDate: '2026-05-21',
    releaseDateAtTime: GTA6_TARGET,
    sourceUrl: 'https://www.gtaboom.com/take-two-just-set-their-earnings-call-date-8af6',
    sourceConfidence: 'reported',
    notes:
      'Take-Two Q4/FY2026 call — the last investor checkpoint before the summer marketing push. NEEDS VERIFICATION of what was actually said about GTA VI on this call.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gta6_cover_art_preorder_date',
    game: 'GTA_VI',
    eventType: 'website_update',
    announcementDate: '2026-06-18',
    releaseDateAtTime: GTA6_TARGET,
    sourceUrl:
      'https://www.rockstargames.com/newswire/article/5171972o3ak5oa/pre-order-grand-theft-auto-vi-on-june-25',
    sourceConfidence: 'official',
    notes:
      'Rockstar revealed the cover art via a short teaser and announced that pre-orders would open on 25 June. NEEDS VERIFICATION — secondary sources disagree on whether the Newswire post went up on 17 or 18 June.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gta6_editions',
    game: 'GTA_VI',
    eventType: 'editions',
    announcementDate: '2026-06-24',
    releaseDateAtTime: GTA6_TARGET,
    sourceUrl:
      'https://www.forbes.com/sites/paultassi/2026/06/24/rockstar-reveals-gta-6s-price-is-80-confirms-preorder-time-bonuses/',
    sourceConfidence: 'reported',
    notes:
      'Pricing and editions confirmed ahead of pre-orders: $79.99 Standard, $99.99 Ultimate, with pre-order bonuses detailed.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_gta6_preorders',
    game: 'GTA_VI',
    eventType: 'preorders',
    announcementDate: '2026-06-25',
    releaseDateAtTime: GTA6_TARGET,
    sourceUrl:
      'https://www.rockstargames.com/newswire/article/5171972o3ak5oa/pre-order-grand-theft-auto-vi-on-june-25',
    sourceConfidence: 'official',
    notes:
      'Pre-orders opened for PS5 and Xbox Series X|S on digital storefronts and select retailers, with digital preload scheduled for 12 November 2026. At T-147 this is the anchor beat for the GTA VI-only model.',
    verificationStatus: 'verified',
  },
];
