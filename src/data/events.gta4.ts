/**
 * SAMPLE DATA — Grand Theft Auto IV campaign (released 29 April 2008).
 *
 * This is the thinnest of the five campaigns. Contemporary 2007-08 coverage is poorly
 * indexed today, so several beats that certainly happened (screenshot drops, preview
 * events, pre-order and edition announcements) are absent rather than guessed at.
 * Nothing here is invented: rows without a confirmed source carry `sourceUrl: null`,
 * `unverified` confidence and `needs_verification` status.
 *
 * See docs/DATA_SOURCES.md for the sourcing methodology and its limits.
 */

import type { SeedEvent } from './types.ts';

export const GTA_IV_EVENTS: SeedEvent[] = [
  {
    id: 'seed_gta4_reveal_trailer',
    game: 'GTA_IV',
    eventType: 'reveal_trailer',
    announcementDate: '2007-03-29',
    releaseDateAtTime: '2007-10-16',
    sourceUrl: 'https://gta.fandom.com/wiki/Grand_Theft_Auto_IV/Trailers',
    sourceConfidence: 'community',
    notes:
      'Trailer 1, "Things Will Be Different". The release date public at the time was 16 October 2007 in North America — a date the game did not make.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gta4_trailer_2',
    game: 'GTA_IV',
    eventType: 'story_trailer',
    announcementDate: '2007-06-28',
    releaseDateAtTime: '2007-10-16',
    sourceUrl: 'https://gta.fandom.com/wiki/Grand_Theft_Auto_IV/Trailers',
    sourceConfidence: 'community',
    notes:
      'Trailer 2, "Looking for that Special Someone". Contemporary coverage of this trailer appeared in early July 2007.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gta4_delay',
    game: 'GTA_IV',
    eventType: 'delay',
    announcementDate: '2007-08-02',
    releaseDateAtTime: null,
    releaseWindowLabel: "Take-Two fiscal Q2 2008 (Feb–Apr 2008)",
    sourceUrl: 'https://www.gta4.net/overview/',
    sourceConfidence: 'community',
    notes:
      'Take-Two announced GTA IV would miss its 16 October 2007 date and slip to the second quarter of fiscal 2008. No exact replacement date was given, so events between here and January 2008 carry no measurable days-before-release figure.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gta4_trailer_3',
    game: 'GTA_IV',
    eventType: 'story_trailer',
    announcementDate: '2007-12-06',
    releaseDateAtTime: null,
    releaseWindowLabel: 'Take-Two fiscal Q2 2008 (Feb–Apr 2008)',
    sourceUrl: 'https://gta.fandom.com/wiki/Grand_Theft_Auto_IV/Trailers',
    sourceConfidence: 'community',
    notes:
      'Trailer 3, "Move Up, Ladies". Released while only a fiscal-quarter window was public, so it contributes no days-before-release sample.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gta4_date_confirmed',
    game: 'GTA_IV',
    eventType: 'website_update',
    announcementDate: '2008-01-24',
    releaseDateAtTime: '2008-04-29',
    sourceUrl: 'https://www.gta4.net/overview/',
    sourceConfidence: 'community',
    notes:
      'Rockstar announced a worldwide release date of 29 April 2008, replacing the fiscal-quarter window. Categorised as a website update because it was an announcement rather than a trailer or a delay.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gta4_launch_trailer',
    game: 'GTA_IV',
    eventType: 'launch_trailer',
    announcementDate: '2008-03-27',
    releaseDateAtTime: '2008-04-29',
    sourceUrl: 'https://gta.fandom.com/wiki/Grand_Theft_Auto_IV/Trailers',
    sourceConfidence: 'community',
    notes: 'Trailer 4, "Good Lord, What Are You Doing?" — the final pre-release trailer.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gta4_review_embargo',
    game: 'GTA_IV',
    eventType: 'review_embargo',
    announcementDate: '2008-04-28',
    releaseDateAtTime: '2008-04-29',
    sourceUrl: null,
    sourceConfidence: 'unverified',
    notes:
      'NEEDS VERIFICATION — GTA IV reviews are generally remembered as going live the day before launch, but no source for the exact embargo date was found. Treat this row as a placeholder: confirm or correct it before relying on the review-embargo prediction.',
    verificationStatus: 'needs_verification',
  },
];
