/**
 * SAMPLE DATA — Grand Theft Auto V campaign (released 17 September 2013).
 *
 * The best-documented pre-GTA VI campaign, and the strongest source of late-phase
 * timing signal: gameplay video at T-70, Online reveal at T-33, launch trailer at T-19.
 */

import type { SeedEvent } from './types.ts';

const GTAV_RELEASE = '2013-09-17';

export const GTA_V_EVENTS: SeedEvent[] = [
  {
    id: 'seed_gtav_announcement',
    game: 'GTA_V',
    eventType: 'website_update',
    announcementDate: '2011-10-25',
    releaseDateAtTime: null,
    releaseWindowLabel: 'No window announced',
    sourceUrl:
      'https://www.gamespot.com/articles/with-gta-6s-release-approaching-lets-look-back-at-how-rockstar-revealed-gta-5/1100-6514509/',
    sourceConfidence: 'reported',
    notes:
      'Rockstar confirmed Grand Theft Auto V existed and announced that a trailer would follow on 2 November. No release window was attached.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_gtav_reveal_trailer',
    game: 'GTA_V',
    eventType: 'reveal_trailer',
    announcementDate: '2011-11-02',
    releaseDateAtTime: null,
    releaseWindowLabel: 'No window announced',
    sourceUrl:
      'https://www.gamespot.com/articles/with-gta-6s-release-approaching-lets-look-back-at-how-rockstar-revealed-gta-5/1100-6514509/',
    sourceConfidence: 'reported',
    notes:
      'Trailer 1. Arrived a week after the announcement and carried no release date — the same pattern GTA VI followed twelve years later.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_gtav_spring_window',
    game: 'GTA_V',
    eventType: 'website_update',
    announcementDate: '2012-10-30',
    releaseDateAtTime: null,
    releaseWindowLabel: 'Spring 2013',
    sourceUrl: 'https://gta.fandom.com/wiki/Grand_Theft_Auto_V',
    sourceConfidence: 'community',
    notes: 'Rockstar confirmed a Spring 2013 release window — a window the game did not make.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gtav_trailer_2',
    game: 'GTA_V',
    eventType: 'story_trailer',
    announcementDate: '2012-11-14',
    releaseDateAtTime: null,
    releaseWindowLabel: 'Spring 2013',
    sourceUrl: 'https://gta.fandom.com/wiki/Grand_Theft_Auto_V/Trailers',
    sourceConfidence: 'community',
    notes: 'Trailer 2, released against the Spring 2013 window rather than a fixed date.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gtav_delay',
    game: 'GTA_V',
    eventType: 'delay',
    announcementDate: '2013-01-31',
    releaseDateAtTime: GTAV_RELEASE,
    sourceUrl: 'https://gta.fandom.com/wiki/Grand_Theft_Auto_V',
    sourceConfidence: 'community',
    notes:
      'Delayed from Spring 2013 to 17 September 2013, citing polish. NEEDS VERIFICATION on the exact day: secondary sources place this in "late January 2013"; 31 January has not been independently confirmed here.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gtav_trailer_3',
    game: 'GTA_V',
    eventType: 'story_trailer',
    announcementDate: '2013-04-30',
    releaseDateAtTime: GTAV_RELEASE,
    sourceUrl: 'https://gta.fandom.com/wiki/Grand_Theft_Auto_V/Trailers',
    sourceConfidence: 'community',
    notes: 'The "Michael. Franklin. Trevor." character trailers, introducing the three protagonists.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_gtav_editions',
    game: 'GTA_V',
    eventType: 'editions',
    announcementDate: '2013-05-23',
    releaseDateAtTime: GTAV_RELEASE,
    sourceUrl:
      'https://blog.playstation.com/2013/05/23/announcing-the-grand-theft-auto-v-special-edition-and-collectors-edition-available-for-pre-order-starting-today/',
    sourceConfidence: 'official',
    notes:
      'Special Edition ($79.99) and Collector\'s Edition ($149.99) announced with full contents, on the same day pre-orders opened.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_gtav_preorders',
    game: 'GTA_V',
    eventType: 'preorders',
    announcementDate: '2013-05-23',
    releaseDateAtTime: GTAV_RELEASE,
    sourceUrl:
      'https://blog.playstation.com/2013/05/23/announcing-the-grand-theft-auto-v-special-edition-and-collectors-edition-available-for-pre-order-starting-today/',
    sourceConfidence: 'official',
    notes:
      'Pre-orders opened the same day the editions were revealed. Note the contrast with GTA VI, where pre-orders opened much later relative to launch.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_gtav_gameplay_video',
    game: 'GTA_V',
    eventType: 'gameplay_video',
    announcementDate: '2013-07-09',
    releaseDateAtTime: GTAV_RELEASE,
    sourceUrl: 'https://www.aol.com/news/2013-07-09-gta-v-debut-gameplay-trailer-released.html',
    sourceConfidence: 'reported',
    notes:
      'The debut gameplay video — roughly five minutes of driving, gunplay and the three protagonists. Landed at T-70, closely matching RDR2\'s T-78.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_gtav_online_reveal',
    game: 'GTA_V',
    eventType: 'online_reveal',
    announcementDate: '2013-08-15',
    releaseDateAtTime: GTAV_RELEASE,
    sourceUrl: 'https://kotaku.com/how-rockstar-hyped-people-up-for-gta-v-over-a-decade-ago-2000665773',
    sourceConfidence: 'reported',
    notes: 'A gameplay overview giving the first look at GTA Online, which launched after the game itself.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_gtav_launch_trailer',
    game: 'GTA_V',
    eventType: 'launch_trailer',
    announcementDate: '2013-08-29',
    releaseDateAtTime: GTAV_RELEASE,
    sourceUrl: 'https://kotaku.com/how-rockstar-hyped-people-up-for-gta-v-over-a-decade-ago-2000665773',
    sourceConfidence: 'reported',
    notes:
      'The final pre-release trailer, later used as the TV commercial. Just over two weeks before launch.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_gtav_review_embargo',
    game: 'GTA_V',
    eventType: 'review_embargo',
    announcementDate: '2013-09-16',
    releaseDateAtTime: GTAV_RELEASE,
    sourceUrl: null,
    sourceConfidence: 'unverified',
    notes:
      'NEEDS VERIFICATION — GTA V reviews are generally remembered as appearing the day before launch, but no source confirming the embargo date was found. Placeholder only.',
    verificationStatus: 'needs_verification',
  },
];
